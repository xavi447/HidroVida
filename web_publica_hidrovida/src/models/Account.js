import { query } from '../../server/db.js';

/**
 * Modelo para la tabla 'cuentas'
 * Maneja las cuentas autorizadas (antiguas y nuevas) para el registro de usuarios.
 */
export const initAccountTable = async (dbQuery = query) => {
  const sql = `
    CREATE TABLE IF NOT EXISTS cuentas (
        id_cuenta SERIAL PRIMARY KEY,
        numero_cuenta VARCHAR(50) NOT NULL UNIQUE,
        tipo_formato VARCHAR(20) NOT NULL CHECK (tipo_formato IN ('antigua', 'nueva')),
        utilizada BOOLEAN DEFAULT FALSE,
        usuario_id INT NULL REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE,
        fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_cuentas_numero_cuenta ON cuentas(numero_cuenta);
  `;
  await dbQuery(sql);
};

export const AccountModel = {
  /**
   * Busca una cuenta por su número (normalizado o exacto)
   */
  async findByNumber(numeroCuenta, executor = query) {
    const cleanNumber = String(numeroCuenta).replace(/[\s\-_]/g, '');
    const sql = `
      SELECT * FROM cuentas 
      WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2
      LIMIT 1
    `;
    const result = await executor(sql, [numeroCuenta, cleanNumber]);
    if (result.rows[0]) {
      return result.rows[0];
    }

    // Si no está en cuentas, buscar en usuarios y registrar automáticamente en cuentas
    const userSql = `
      SELECT id_usuario, numero_cuenta FROM usuarios 
      WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = $2
      LIMIT 1
    `;
    const userResult = await executor(userSql, [numeroCuenta, cleanNumber]);
    if (userResult.rows[0]) {
      const u = userResult.rows[0];
      const insertSql = `
        INSERT INTO cuentas (numero_cuenta, tipo_formato, utilizada, usuario_id)
        VALUES ($1, 'nueva', true, $2)
        ON CONFLICT (numero_cuenta) DO UPDATE SET usuario_id = EXCLUDED.usuario_id
        RETURNING *
      `;
      const inserted = await executor(insertSql, [u.numero_cuenta, u.id_usuario]);
      return inserted.rows[0];
    }

    return null;
  },

  /**
   * Crea una nueva cuenta en la base de datos
   */
  async create({ numero_cuenta, tipo_formato, utilizada = false, usuario_id = null }, executor = query) {
    const sql = `
      INSERT INTO cuentas (numero_cuenta, tipo_formato, utilizada, usuario_id)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const result = await executor(sql, [numero_cuenta, tipo_formato, utilizada, usuario_id]);
    return result.rows[0];
  },

  /**
   * Marca una cuenta como utilizada y la asocia a un usuario
   */
  async markAsUsed(numeroCuenta, usuarioId, executor = query) {
    const sql = `
      UPDATE cuentas 
      SET utilizada = TRUE, usuario_id = $1 
      WHERE numero_cuenta = $2 OR replace(numero_cuenta, '-', '') = $3
      RETURNING *
    `;
    const cleanNumber = String(numeroCuenta).replace(/[\s\-_]/g, '');
    const result = await executor(sql, [usuarioId, numeroCuenta, cleanNumber]);
    return result.rows[0] || null;
  },

  /**
   * Verifica si la cuenta existe
   */
  async exists(numeroCuenta, executor = query) {
    const acc = await this.findByNumber(numeroCuenta, executor);
    return !!acc;
  }
};

export default AccountModel;
