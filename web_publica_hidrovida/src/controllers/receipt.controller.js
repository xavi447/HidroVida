/**
 * Controlador de recibos (receipt.controller.js)
 * Implementa generación transaccional, consultas y seguridad.
 */
import { pool } from '../../server/db.js';
import { ReceiptModel, TarifaModel, formatReceiptDTO } from '../models/Receipt.js';
import { AccountModel } from '../models/Account.js';
import { calculateReceipt } from '../services/billing.service.js';
import { validateReceiptInput } from '../validators/receipt.validator.js';

// ── Generación de recibo ───────────────────────────────────────────────

/**
 * POST /api/receipts
 * Requiere JWT + rol admin.
 * - Calcula consumo, cuota base y total mediante billing.service.
 * - Crea el recibo dentro de una transacción para garantizar atomicidad.
 * - Maneja reintentos sin duplicar (UNIQUE constraint + rollback).
 */
export const generateReceipt = async (req, res) => {
  // Si el middleware validateReceipt no se ejecutó (por ejemplo en tests), validar aquí
  const { isValid, errors, cleanData } = validateReceiptInput(req.body);
  if (!isValid) {
    return res.status(400).json({
      code:    'VALIDATION_ERROR',
      error:   'Error de validación en los datos del recibo.',
      details: errors
    });
  }

  const { numero_cuenta, periodo, lectura_anterior, lectura_actual } = cleanData;

  // Obtener la cuenta: primero buscar en tabla 'cuentas', luego en 'usuarios'
  let cuenta_id;
  const account = req.account || await AccountModel.findByNumber(numero_cuenta);
  if (account) {
    cuenta_id = account.id_cuenta;
  } else {
    // La cuenta no está en la tabla 'cuentas', buscar en 'usuarios'
    const userResult = await pool.query(
      `SELECT id_usuario FROM usuarios WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2 LIMIT 1`,
      [numero_cuenta, String(numero_cuenta).replace(/[\s\-_]/g, '')]
    );
    if (!userResult.rows.length) {
      return res.status(404).json({
        code:  'ACCOUNT_NOT_FOUND',
        error: 'La cuenta proporcionada no está registrada en el sistema.'
      });
    }
    // Insertar automáticamente en tabla cuentas para mantener consistencia
    const inserted = await pool.query(
      `INSERT INTO cuentas (numero_cuenta, tipo_formato, utilizada, usuario_id)
       VALUES ($1, 'nueva', true, $2)
       ON CONFLICT (numero_cuenta) DO UPDATE SET usuario_id = EXCLUDED.usuario_id
       RETURNING id_cuenta`,
      [numero_cuenta, userResult.rows[0].id_usuario]
    );
    cuenta_id = inserted.rows[0].id_cuenta;
  }

  // Iniciar transacción (rollback ante fallos)
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Executor que usa el cliente transaccional
    const txExecutor = (sql, params) => client.query(sql, params);

    // Verificar duplicado antes de insertar (sin registros incompletos)
    const alreadyExists = await ReceiptModel.existsForPeriod(cuenta_id, periodo, txExecutor);
    if (alreadyExists) {
      if (req.body.actualizar || req.body.sobrescribir) {
        const billing = await calculateReceipt({ lectura_anterior, lectura_actual });
        const updatedReceipt = await ReceiptModel.updateForPeriod(
          {
            cuenta_id,
            periodo,
            lectura_anterior,
            lectura_actual,
            consumo:       billing.consumo,
            cuota_base:    billing.cuota_base,
            costo_consumo: billing.costo_consumo,
            total:         billing.total,
            id_tarifa:     billing.id_tarifa
          },
          txExecutor
        );
        await client.query('COMMIT');
        return res.status(200).json({
          message: 'Recibo actualizado exitosamente.',
          recibo:  formatReceiptDTO({ ...updatedReceipt, numero_cuenta })
        });
      }

      await client.query('ROLLBACK');
      return res.status(409).json({
        code:  'DUPLICATE_RECEIPT',
        error: 'Ya existe un recibo generado para esta cuenta en el período indicado.'
      });
    }

    // Calcular valores usando billing.service (DECIMAL seguro)
    const billing = await calculateReceipt({ lectura_anterior, lectura_actual });

    // Insertar recibo
    const newReceipt = await ReceiptModel.create(
      {
        cuenta_id,
        periodo,
        lectura_anterior,
        lectura_actual,
        consumo:       billing.consumo,
        cuota_base:    billing.cuota_base,
        costo_consumo: billing.costo_consumo,
        total:         billing.total,
        id_tarifa:     billing.id_tarifa
      },
      txExecutor
    );

    const userRow = await client.query(
      `SELECT u.nombre_completo AS titular 
       FROM cuentas c 
       LEFT JOIN usuarios u ON u.id_usuario = c.usuario_id 
       WHERE c.id_cuenta = $1`,
      [cuenta_id]
    );
    const titular = userRow.rows[0]?.titular || null;

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Recibo generado exitosamente.',
      recibo:  formatReceiptDTO({ ...newReceipt, numero_cuenta, titular })
    });

  } catch (err) {
    await client.query('ROLLBACK');

    // Código de error de constraint UNIQUE de PostgreSQL
    if (err.code === '23505') {
      return res.status(409).json({
        code:  'DUPLICATE_RECEIPT',
        error: 'Ya existe un recibo para esta cuenta en el período indicado.'
      });
    }

    console.error('Error al generar recibo:', err.message);
    return res.status(500).json({
      code:  'INTERNAL_ERROR',
      error: 'Error interno del servidor al generar el recibo.'
    });

  } finally {
    client.release();
  }
};

// ── Consulta de recibos propios (usuario autenticado) ──────────────────

/**
 * GET /api/receipts/me
 * Solo devuelve recibos de la cuenta asociada al token JWT del usuario.
 * Valida propiedad del recurso → el usuario no puede ver recibos de otra cuenta.
 */
export const getMyReceipts = async (req, res) => {
  try {
    // El token incluye numeroCuenta (ver server.js /api/login)
    const numeroCuenta = req.user?.numeroCuenta || req.user?.numero_cuenta;
    if (!numeroCuenta) {
      return res.status(401).json({
        code:  'UNAUTHORIZED',
        error: 'No se pudo determinar la cuenta del usuario autenticado.'
      });
    }

    const account = await AccountModel.findByNumber(numeroCuenta);
    if (!account) {
      return res.status(404).json({
        code:  'ACCOUNT_NOT_FOUND',
        error: 'No se encontró la cuenta asociada a este usuario.'
      });
    }

    const rows = await ReceiptModel.findByAccount(account.id_cuenta);
    return res.status(200).json(rows.map(formatReceiptDTO));

  } catch (err) {
    console.error('Error al consultar recibos del usuario:', err.message);
    return res.status(500).json({
      code:  'INTERNAL_ERROR',
      error: 'Error interno al obtener los recibos.'
    });
  }
};

// ── Listado global (admin) ─────────────────────────────────────────────

/**
 * GET /api/receipts
 * Devuelve todos los recibos emitidos. Requiere rol admin.
 */
export const getAllReceipts = async (req, res) => {
  try {
    const rows = await ReceiptModel.findAll();
    return res.status(200).json(rows.map(formatReceiptDTO));
  } catch (err) {
    console.error('Error al listar recibos:', err.message);
    return res.status(500).json({
      code:  'INTERNAL_ERROR',
      error: 'Error interno al obtener el listado de recibos.'
    });
  }
};

// ── Última lectura de una cuenta ───────────────────────────────────────

/**
 * GET /api/accounts/:number/last-reading
 * Devuelve la última lectura registrada para una cuenta.
 * Requiere JWT. Admin puede consultar cualquier cuenta; usuario, solo la propia.
 */
export const getLastReading = async (req, res) => {
  try {
    const { number } = req.params;
    const userRole   = String(req.user?.rol || req.user?.role || '').toLowerCase();
    const isAdmin    = userRole === 'admin' || userRole === 'administrador';

    // Usuario regular solo puede ver su propia cuenta
    if (req.user && !isAdmin) {
      const tokenCuenta = req.user?.numeroCuenta || req.user?.numero_cuenta || '';
      const cleanToken  = String(tokenCuenta).replace(/[\s\-_]/g, '');
      const cleanParam  = String(number).replace(/[\s\-_]/g, '');
      if (cleanToken && cleanToken !== cleanParam) {
        return res.status(403).json({
          code:  'FORBIDDEN',
          error: 'No tienes permiso para consultar la lectura de otra cuenta.'
        });
      }
    }

    const reading = await ReceiptModel.getLastReading(number);
    if (!reading) {
      return res.status(200).json({
        ultima_lectura: 0,
        ultimo_periodo: null,
        message: 'Sin lecturas previas registradas para esta cuenta.'
      });
    }

    return res.status(200).json(reading);

  } catch (err) {
    console.error('Error al obtener última lectura:', err.message);
    return res.status(500).json({
      code:  'INTERNAL_ERROR',
      error: 'Error interno al obtener la última lectura.'
    });
  }
};

// ── Tarifas (admin) ───────────────────────────────────────────────────────────

/**
 * GET /api/receipts/tarifas
 * Listado de todas las tarifas configuradas.
 */
export const getTarifas = async (req, res) => {
  try {
    const rows = await TarifaModel.getAll();
    return res.status(200).json(rows);
  } catch (err) {
    console.error('Error al listar tarifas:', err.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno al obtener las tarifas.'
    });
  }
};

// ── Usuarios facturables (admin) ─────────────────────────────────────────────

/**
 * GET /api/receipts/users
 * Retorna los usuarios registrados con rol 'Usuario' para facturación (excluye administradores).
 */
export const getBillableUsers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id_usuario AS id,
        u.nombre_completo AS nombre,
        u.numero_cuenta AS cuenta,
        COALESCE(z.nombre_zona, 'Sector General') AS zona,
        r.nombre_rol AS rol,
        COALESCE(u.activo, TRUE) AS activo,
        COALESCE(
          (
            SELECT rec.lectura_actual
            FROM recibos rec
            JOIN cuentas c ON c.id_cuenta = rec.cuenta_id
            WHERE c.numero_cuenta = u.numero_cuenta
               OR replace(replace(c.numero_cuenta, '-', ''), ' ', '') = replace(replace(u.numero_cuenta, '-', ''), ' ', '')
               OR c.usuario_id = u.id_usuario
            ORDER BY rec.periodo DESC, rec.fecha_emision DESC, rec.id_recibo DESC
            LIMIT 1
          ),
          0
        ) AS lectura_anterior
      FROM usuarios u
      JOIN roles r ON u.id_rol = r.id_rol
      LEFT JOIN zonas z ON u.id_zona = z.id_zona
      WHERE LOWER(r.nombre_rol) = 'usuario'
        AND u.numero_cuenta IS NOT NULL
      ORDER BY u.nombre_completo ASC
    `);

    return res.status(200).json(result.rows);
  } catch (err) {
    console.error('Error al listar usuarios para facturación:', err.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno al obtener usuarios para facturación.'
    });
  }
};

/**
 * PATCH /api/receipts/:id/pay
 * Marca un recibo como 'Pagado' en la base de datos
 */
export const payReceipt = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID del recibo debe ser un número entero positivo.'
      });
    }
    const result = await pool.query(
      `UPDATE recibos SET estado = 'Pagado' WHERE id_recibo = $1 RETURNING *`,
      [id]
    );
    if (!result.rows.length) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        error: 'Recibo no encontrado.'
      });
    }
    return res.status(200).json({
      message: 'Recibo pagado exitosamente.',
      recibo: formatReceiptDTO(result.rows[0])
    });
  } catch (err) {
    console.error('Error al pagar recibo:', err.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno al procesar el pago del recibo.'
    });
  }
};

export default {
  generateReceipt,
  getMyReceipts,
  getAllReceipts,
  getLastReading,
  getTarifas,
  getBillableUsers,
  payReceipt
};

