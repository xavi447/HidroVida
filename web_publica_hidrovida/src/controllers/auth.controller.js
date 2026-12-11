import { query, pool } from '../../server/db.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { normalizeAccount, validateAccountFormat } from '../utils/accountValidation.js';
import { AccountModel } from '../models/Account.js';
import { hashPassword, validatePasswordStrength } from '../utils/password.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config({ path: path.join(__dirname, '../../server/.env') });

/**
 * Tarea 3: POST /api/auth/validate-account
 * Handler handler checkAccountExists que consulta la BD con el número normalizado
 * y verifica si existe y si ya está asociada a un usuario.
 */
export const checkAccountExists = async (req, res) => {
  try {
    const { numeroCuenta, numero_cuenta } = req.body;
    const accountInput = numeroCuenta || numero_cuenta;

    if (!accountInput) {
      return res.status(400).json({
        code: 'MISSING_ACCOUNT',
        message: 'El número de cuenta es obligatorio.'
      });
    }

    // 1. Pre-validación del formato
    const formatValidation = validateAccountFormat(accountInput);
    if (!formatValidation.isValid) {
      return res.status(400).json({
        code: formatValidation.code,
        message: formatValidation.message
      });
    }

    const normalized = formatValidation.normalized;

    // 2. Consulta a la base de datos (tabla cuentas)
    const account = await AccountModel.findByNumber(accountInput);

    // Si la cuenta NO existe en la base de datos
    if (!account) {
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Este número de cuenta no existe. Verifica los datos ingresados.'
      });
    }

    // 3. Verificar si la cuenta ya está utilizada o asociada a un usuario
    const userCheck = await query(
      `SELECT id_usuario FROM usuarios WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2`,
      [accountInput, normalized]
    );

    if (account.utilizada || account.usuario_id !== null || userCheck.rows.length > 0) {
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_REGISTERED',
        message: 'Este número de cuenta ya está registrado. Verifica los datos o inicia sesión.'
      });
    }

    // 4. Cuenta válida y disponible
    return res.status(200).json({
      code: 'ACCOUNT_AVAILABLE',
      message: 'El número de cuenta es válido y está disponible para registro.',
      account: {
        numero_cuenta: account.numero_cuenta,
        tipo_formato: account.tipo_formato
      }
    });

  } catch (error) {
    console.error('Error en validate-account:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocurrió un error interno al validar el número de cuenta.'
    });
  }
};

/**
 * Tarea 4: POST /api/auth/register
 * Servicio de registro con re-validación del lado servidor y transacción atómica.
 */
export const registerUser = async (req, res) => {
  let client;

  try {
    const { nombreCompleto, numeroCuenta, numero_cuenta, password, confirmPassword, sectorZona } = req.body;
    const rawAccount = numeroCuenta || numero_cuenta;

    // 1. Validaciones básicas de campos obligatorios
    if (!nombreCompleto || !rawAccount || !password || !sectorZona) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        message: 'Todos los campos son obligatorios (Nombre completo, Número de cuenta, Contraseña y Zona/Sector).'
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        code: 'PASSWORD_MISMATCH',
        message: 'Las contraseñas no coinciden.'
      });
    }

    // 2. Validación de seguridad de contraseña
    const passwordVal = validatePasswordStrength(password);
    if (!passwordVal.isValid) {
      return res.status(400).json({
        code: 'WEAK_PASSWORD',
        message: passwordVal.message
      });
    }

    // 3. Pre-validación de formato de cuenta servidor
    const formatValidation = validateAccountFormat(rawAccount);
    if (!formatValidation.isValid) {
      return res.status(400).json({
        code: formatValidation.code,
        message: formatValidation.message
      });
    }

    const normalized = formatValidation.normalized;

    // Obtener conexión del pool (dentro del try para manejar errores de BD)
    client = await pool.connect();

    // INICIO DE LA TRANSACCIÓN
    await client.query('BEGIN');

    // 4. Bloqueo de fila y control de concurrencia en la tabla 'cuentas' (FOR UPDATE)
    const accResult = await client.query(
      `SELECT * FROM cuentas 
       WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2 
       FOR UPDATE`,
      [rawAccount, normalized]
    );

    let account;

    if (accResult.rows.length === 0) {
      // Si la cuenta no está precargada en la tabla cuentas, verificamos si existe en usuarios
      const userCheck = await client.query(
        `SELECT id_usuario FROM usuarios 
         WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2`,
        [rawAccount, normalized]
      );

      if (userCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          code: 'ACCOUNT_ALREADY_REGISTERED',
          message: 'Este número de cuenta ya está registrado. Verifica los datos o inicia sesión.'
        });
      }

      await client.query('ROLLBACK');
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Este número de cuenta no existe. Verifica los datos ingresados.'
      });
    } else {
      account = accResult.rows[0];
    }

    // 5. Verificar si la cuenta ya ha sido utilizada
    if (account.utilizada || account.usuario_id) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_REGISTERED',
        message: 'Este número de cuenta ya está registrado. Verifica los datos o inicia sesión.'
      });
    }

    // 6. Verificar también en la tabla usuarios para prevenir condiciones de carrera
    const userExistCheck = await client.query(
      `SELECT id_usuario FROM usuarios 
       WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2`,
      [rawAccount, normalized]
    );

    if (userExistCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_REGISTERED',
        message: 'Este número de cuenta ya está registrado. Verifica los datos o inicia sesión.'
      });
    }

    // 7. Resolver id_zona (crearla si no existe en el catálogo)
    let zonaResult = await client.query('SELECT id_zona FROM zonas WHERE nombre_zona = $1', [sectorZona]);
    let id_zona;

    if (zonaResult.rows.length === 0) {
      const insertZona = await client.query(
        'INSERT INTO zonas (nombre_zona) VALUES ($1) RETURNING id_zona',
        [sectorZona]
      );
      id_zona = insertZona.rows[0].id_zona;
    } else {
      id_zona = zonaResult.rows[0].id_zona;
    }

    // 8. Resolver id_rol por defecto ('Usuario')
    const rolResult = await client.query("SELECT id_rol FROM roles WHERE nombre_rol = 'Usuario'");
    if (rolResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(500).json({
        code: 'ROLE_ERROR',
        message: 'Rol por defecto "Usuario" no encontrado en el sistema.'
      });
    }
    const id_rol = rolResult.rows[0].id_rol;

    // 9. Hashear contraseña usando la utilidad segura
    const passwordHash = await hashPassword(password);

    // 10. Insertar usuario en la tabla 'usuarios'
    const insertUser = await client.query(
      `INSERT INTO usuarios (nombre_completo, numero_cuenta, password_hash, id_zona, id_rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id_usuario, nombre_completo, numero_cuenta`,
      [nombreCompleto, account ? account.numero_cuenta : rawAccount, passwordHash, id_zona, id_rol]
    );

    const newUser = insertUser.rows[0];

    // 11. Marcar la cuenta como utilizada y vincularla al nuevo usuario en 'cuentas'
    if (account) {
      await client.query(
        `UPDATE cuentas SET utilizada = TRUE, usuario_id = $1 WHERE id_cuenta = $2`,
        [newUser.id_usuario, account.id_cuenta]
      );
    }

    // CONFIRMAR LA TRANSACCIÓN
    await client.query('COMMIT');

    return res.status(201).json({
      code: 'REGISTER_SUCCESS',
      message: 'Usuario registrado exitosamente',
      user: newUser
    });

  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (e) { /* ignore rollback error */ }
    }
    console.error('Error en registerUser:', error.message);

    if (error.code === '23505') {
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_REGISTERED',
        message: 'Este número de cuenta ya está registrado. Verifica los datos o inicia sesión.'
      });
    }

    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Error interno del servidor al procesar el registro.'
    });
  } finally {
    if (client) client.release();
  }
};

/**
 * GET /api/auth/me
 * Verifica la sesión JWT activa y devuelve los datos/rol reales del usuario.
 */
export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        error: 'Sesión no válida.'
      });
    }

    try {
      const result = await query(
        `SELECT u.id_usuario AS id, u.nombre_completo AS nombre, u.numero_cuenta AS cuenta,
                COALESCE(u.activo, TRUE) AS activo, r.nombre_rol AS rol
         FROM usuarios u
         JOIN roles r ON u.id_rol = r.id_rol
         WHERE u.id_usuario = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({
          code: 'USER_NOT_FOUND',
          error: 'El usuario asociado a esta sesión ya no existe.'
        });
      }

      if (result.rows[0].activo === false) {
        return res.status(403).json({
          code: 'ACCOUNT_INACTIVE',
          error: 'Tu cuenta ha sido desactivada. Comunícate con la administración.'
        });
      }

      return res.status(200).json({ user: result.rows[0] });
    } catch (dbErr) {
      // Si la BD no está disponible temporalmente, usar el payload ya verificado criptográficamente por authenticateJWT
      return res.status(200).json({
        user: {
          id: req.user.id,
          cuenta: req.user.numeroCuenta,
          rol: req.user.rol
        }
      });
    }
  } catch (error) {
    console.error('Error en getCurrentUser:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Error interno al verificar la sesión.'
    });
  }
};

/**
 * GET /api/admin/accounts
 * Lista las cuentas autorizadas en el sistema (disponibles y utilizadas).
 */
export const listAuthorizedAccounts = async (req, res) => {
  try {
    const result = await query(
      `SELECT id_cuenta, numero_cuenta, tipo_formato, utilizada, usuario_id, fecha_creacion
       FROM cuentas
       ORDER BY utilizada ASC, fecha_creacion DESC`
    );
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error en listAuthorizedAccounts:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Error al consultar las cuentas autorizadas.'
    });
  }
};

/**
 * POST /api/admin/accounts
 * Autoriza un nuevo número de cuenta para que un cliente pueda registrarse.
 */
export const createAuthorizedAccount = async (req, res) => {
  try {
    const rawAccount = (req.body?.numeroCuenta || req.body?.numero_cuenta || '').trim();
    const formatValidation = validateAccountFormat(rawAccount);
    if (!formatValidation.isValid) {
      return res.status(400).json({
        code: formatValidation.code,
        error: formatValidation.message
      });
    }

    const normalized = formatValidation.normalized;
    const formattedAccount = formatValidation.tipo_formato === 'nueva'
      ? `${normalized.slice(0, 4)}-${normalized.slice(4, 10)}-${normalized.slice(10, 13)}-${normalized.slice(13, 14)}`
      : normalized;

    const existingAccount = await AccountModel.findByNumber(formattedAccount);
    if (existingAccount) {
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_EXISTS',
        error: 'Este número de cuenta ya existe en el sistema.'
      });
    }

    const created = await AccountModel.create({
      numero_cuenta: formattedAccount,
      tipo_formato: formatValidation.tipo_formato,
      utilizada: false,
      usuario_id: null
    });

    return res.status(201).json({
      message: 'Número de cuenta autorizado exitosamente.',
      account: created
    });
  } catch (error) {
    console.error('Error en createAuthorizedAccount:', error.message);
    if (error.code === '23505') {
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_EXISTS',
        error: 'Este número de cuenta ya existe en el sistema.'
      });
    }
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Error al autorizar el número de cuenta.'
    });
  }
};

/**
 * POST /api/admin/users
 * Crea directamente una cuenta de cliente (rol Usuario) desde el panel administrativo.
 */
export const createCustomerUser = async (req, res) => {
  let client;
  try {
    const nombreCompleto = (req.body?.nombreCompleto || req.body?.nombre || '').trim();
    const rawAccount = (req.body?.numeroCuenta || req.body?.numero_cuenta || '').trim();
    const sectorZona = (req.body?.sectorZona || req.body?.zona || '').trim();
    const password = (req.body?.password || '').trim();

    if (!nombreCompleto || !rawAccount || !sectorZona || !password) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        error: 'Nombre completo, número de cuenta, zona/sector y contraseña son obligatorios.'
      });
    }

    const formatValidation = validateAccountFormat(rawAccount);
    if (!formatValidation.isValid) {
      return res.status(400).json({
        code: formatValidation.code,
        error: formatValidation.message
      });
    }

    const passwordVal = validatePasswordStrength(password);
    if (!passwordVal.isValid) {
      return res.status(400).json({
        code: 'WEAK_PASSWORD',
        error: passwordVal.message
      });
    }

    const normalized = formatValidation.normalized;
    const formattedAccount = formatValidation.tipo_formato === 'nueva'
      ? `${normalized.slice(0, 4)}-${normalized.slice(4, 10)}-${normalized.slice(10, 13)}-${normalized.slice(13, 14)}`
      : normalized;

    client = await pool.connect();
    await client.query('BEGIN');

    const userExistCheck = await client.query(
      `SELECT id_usuario FROM usuarios
       WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2`,
      [formattedAccount, normalized]
    );
    if (userExistCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_REGISTERED',
        error: 'Ya existe un usuario registrado con ese número de cuenta.'
      });
    }

    let zonaResult = await client.query('SELECT id_zona FROM zonas WHERE nombre_zona = $1', [sectorZona]);
    let id_zona;
    if (zonaResult.rows.length === 0) {
      const insertZona = await client.query(
        'INSERT INTO zonas (nombre_zona) VALUES ($1) RETURNING id_zona',
        [sectorZona]
      );
      id_zona = insertZona.rows[0].id_zona;
    } else {
      id_zona = zonaResult.rows[0].id_zona;
    }

    const rolResult = await client.query("SELECT id_rol FROM roles WHERE nombre_rol = 'Usuario'");
    if (rolResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(500).json({
        code: 'ROLE_ERROR',
        error: 'Rol "Usuario" no encontrado en el sistema.'
      });
    }
    const id_rol = rolResult.rows[0].id_rol;

    const passwordHash = await hashPassword(password);
    const insertUser = await client.query(
      `INSERT INTO usuarios (nombre_completo, numero_cuenta, password_hash, id_zona, id_rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id_usuario AS id, nombre_completo AS nombre, numero_cuenta AS cuenta`,
      [nombreCompleto, formattedAccount, passwordHash, id_zona, id_rol]
    );
    const newUser = insertUser.rows[0];

    await client.query(
      `INSERT INTO cuentas (numero_cuenta, tipo_formato, utilizada, usuario_id)
       VALUES ($1, $2, TRUE, $3)
       ON CONFLICT (numero_cuenta) DO UPDATE
       SET utilizada = TRUE, usuario_id = EXCLUDED.usuario_id`,
      [formattedAccount, formatValidation.tipo_formato, newUser.id]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Usuario creado exitosamente.',
      user: {
        ...newUser,
        zona: sectorZona,
        rol: 'Usuario'
      }
    });
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch { /* ignore */ }
    }
    console.error('Error en createCustomerUser:', error.message);
    if (error.code === '23505') {
      return res.status(409).json({
        code: 'ACCOUNT_ALREADY_REGISTERED',
        error: 'Ese número de cuenta ya está registrado.'
      });
    }
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Error interno al crear el usuario.'
    });
  } finally {
    if (client) client.release();
  }
};

/**
 * PATCH /api/admin/users/:id/status
 * Activa o inactiva la cuenta de un usuario (rol Usuario).
 */
export const toggleUserStatus = async (req, res) => {
  try {
    const userId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(userId) || userId <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'ID de usuario inválido.'
      });
    }

    const existingRes = await query(
      `SELECT u.id_usuario AS id, u.nombre_completo AS nombre, u.numero_cuenta AS cuenta,
              COALESCE(u.activo, TRUE) AS activo, r.nombre_rol AS rol
       FROM usuarios u
       JOIN roles r ON u.id_rol = r.id_rol
       WHERE u.id_usuario = $1`,
      [userId]
    );

    if (existingRes.rows.length === 0) {
      return res.status(404).json({
        code: 'USER_NOT_FOUND',
        error: 'No se encontró el usuario.'
      });
    }

    const targetUser = existingRes.rows[0];
    if (String(targetUser.rol || '').toLowerCase() === 'administrador') {
      return res.status(403).json({
        code: 'FORBIDDEN',
        error: 'No se puede desactivar una cuenta de Administrador.'
      });
    }

    const nextActive = typeof req.body?.activo === 'boolean'
      ? req.body.activo
      : !targetUser.activo;

    const updatedRes = await query(
      `UPDATE usuarios
       SET activo = $1
       WHERE id_usuario = $2
       RETURNING id_usuario AS id, nombre_completo AS nombre, numero_cuenta AS cuenta, activo`,
      [nextActive, userId]
    );

    return res.status(200).json({
      message: nextActive
        ? `Cuenta de ${updatedRes.rows[0].nombre} activada.`
        : `Cuenta de ${updatedRes.rows[0].nombre} inactivada.`,
      user: updatedRes.rows[0]
    });
  } catch (error) {
    console.error('Error en toggleUserStatus:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Error al actualizar el estado de la cuenta.'
    });
  }
};

export default {
  checkAccountExists,
  registerUser,
  getCurrentUser,
  listAuthorizedAccounts,
  createAuthorizedAccount,
  createCustomerUser,
  toggleUserStatus
};
