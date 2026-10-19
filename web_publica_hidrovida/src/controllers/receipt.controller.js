/**
 * T-004 / T-005 / T-006: Controlador de recibos (receipt.controller.js)
 * Implementa generación transaccional, consultas y seguridad.
 */
import { pool } from '../../server/db.js';
import { ReceiptModel, TarifaModel, formatReceiptDTO } from '../models/Receipt.js';
import { AccountModel } from '../models/Account.js';
import { calculateReceipt } from '../services/billing.service.js';
import { validateReceiptInput } from '../validators/receipt.validator.js';

// ── T-004: Generación de recibo ───────────────────────────────────────────────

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

  // Obtener la cuenta (puede venir de req.account si pasó por middleware)
  const account = req.account || await AccountModel.findByNumber(numero_cuenta);
  if (!account) {
    return res.status(404).json({
      code:  'ACCOUNT_NOT_FOUND',
      error: `La cuenta "${numero_cuenta}" no existe en el sistema.`
    });
  }

  const cuenta_id = account.id_cuenta;

  // Iniciar transacción (T-004: rollback ante fallos)
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Executor que usa el cliente transaccional
    const txExecutor = (sql, params) => client.query(sql, params);

    // Verificar duplicado antes de insertar (T-004: sin registros incompletos)
    const alreadyExists = await ReceiptModel.existsForPeriod(cuenta_id, periodo, txExecutor);
    if (alreadyExists) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code:  'DUPLICATE_RECEIPT',
        error: `Ya existe un recibo para la cuenta "${numero_cuenta}" en el período "${periodo}".`
      });
    }

    // T-003: Calcular valores usando billing.service (DECIMAL seguro)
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

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Recibo generado exitosamente.',
      recibo:  formatReceiptDTO({ ...newReceipt, numero_cuenta })
    });

  } catch (err) {
    await client.query('ROLLBACK');

    // Código de error de constraint UNIQUE de PostgreSQL
    if (err.code === '23505') {
      return res.status(409).json({
        code:  'DUPLICATE_RECEIPT',
        error: `Ya existe un recibo para la cuenta "${numero_cuenta}" en el período "${periodo}".`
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

// ── T-005: Consulta de recibos propios (usuario autenticado) ──────────────────

/**
 * GET /api/receipts/me
 * Solo devuelve recibos de la cuenta asociada al token JWT del usuario.
 * T-006: Valida propiedad del recurso → el usuario no puede ver recibos de otra cuenta.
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

// ── T-005: Listado global (admin) ─────────────────────────────────────────────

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

// ── T-005: Última lectura de una cuenta ───────────────────────────────────────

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

    // T-006: usuario normal solo puede ver su propia cuenta
    if (!isAdmin) {
      const tokenCuenta = req.user?.numeroCuenta || req.user?.numero_cuenta || '';
      const cleanToken  = String(tokenCuenta).replace(/[\s\-_]/g, '');
      const cleanParam  = String(number).replace(/[\s\-_]/g, '');
      if (cleanToken !== cleanParam) {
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

export default {
  generateReceipt,
  getMyReceipts,
  getAllReceipts,
  getLastReading,
  getTarifas
};
