import { query } from '../../server/db.js';

/**
 * Estados válidos de un recibo
 */
export const RECEIPT_STATES = Object.freeze({
  PENDIENTE: 'Pendiente',
  PAGADO: 'Pagado'
});

/**
 * Inicializa la tabla de tarifas (configurable, no hardcoded) y la tabla de recibos.
 * Crea el modelo y migración con todas las columnas requeridas,
 * UNIQUE(cuenta_id, periodo) y FK a cuentas.
 */
export const initReceiptTable = async (dbQuery = query) => {
  const sql = `
    -- Tabla de tarifas (configurable)
    CREATE TABLE IF NOT EXISTS tarifas (
      id_tarifa    SERIAL PRIMARY KEY,
      vigente_desde DATE NOT NULL DEFAULT CURRENT_DATE,
      cuota_base   NUMERIC(10, 2) NOT NULL,   -- Cargo fijo mensual
      precio_m3    NUMERIC(10, 4) NOT NULL,    -- Precio por m³ consumido
      descripcion  TEXT,
      activa       BOOLEAN NOT NULL DEFAULT TRUE,
      creado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Índice para obtener la tarifa activa más reciente
    CREATE INDEX IF NOT EXISTS idx_tarifas_activa ON tarifas(activa, vigente_desde DESC);

    -- Tabla de recibos
    CREATE TABLE IF NOT EXISTS recibos (
      id_recibo        SERIAL PRIMARY KEY,
      cuenta_id        INT NOT NULL REFERENCES cuentas(id_cuenta) ON DELETE RESTRICT ON UPDATE CASCADE,
      periodo          VARCHAR(7) NOT NULL,                        -- Formato: YYYY-MM
      lectura_anterior NUMERIC(12, 2) NOT NULL,
      lectura_actual   NUMERIC(12, 2) NOT NULL,
      consumo          NUMERIC(12, 2) NOT NULL,                   -- lectura_actual - lectura_anterior (calculado por billing.service)
      cuota_base       NUMERIC(10, 2) NOT NULL,
      costo_consumo    NUMERIC(12, 2) NOT NULL,
      total            NUMERIC(12, 2) NOT NULL,
      estado           VARCHAR(20) NOT NULL DEFAULT 'Pendiente'
                         CHECK (estado IN ('Pendiente', 'Pagado')),
      fecha_emision    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      id_tarifa        INT REFERENCES tarifas(id_tarifa) ON DELETE RESTRICT,

      -- Evitar recibos duplicados por cuenta y periodo
      CONSTRAINT uq_recibo_cuenta_periodo UNIQUE (cuenta_id, periodo)
    );

    CREATE INDEX IF NOT EXISTS idx_recibos_cuenta_id  ON recibos(cuenta_id);
    CREATE INDEX IF NOT EXISTS idx_recibos_periodo     ON recibos(periodo);
    CREATE INDEX IF NOT EXISTS idx_recibos_estado      ON recibos(estado);

    -- Insertar tarifa inicial solo si la tabla está vacía
    INSERT INTO tarifas (cuota_base, precio_m3, descripcion)
    SELECT 5.00, 0.35, 'Tarifa base inicial del sistema HidroVida'
    WHERE NOT EXISTS (SELECT 1 FROM tarifas);
  `;

  try {
    await dbQuery(sql);
    console.log('✅ Tablas "tarifas" y "recibos" verificadas/inicializadas en la BD.');
  } catch (error) {
    console.warn(
      '⚠️ No se pudo inicializar tablas de facturación:',
      error.message
    );
  }
};

/**
 * DTO para serialización consistente de recibos
 */
export const formatReceiptDTO = (row) => {
  if (!row) return null;
  return {
    id:               row.id_recibo || row.id,
    id_recibo:        row.id_recibo || row.id,
    cuenta_id:        row.cuenta_id,
    numero_cuenta:    row.numero_cuenta || null,
    titular:          row.titular || row.nombre_completo || row.nombre || null,
    periodo:          row.periodo,
    lectura_anterior: Number.parseFloat(row.lectura_anterior),
    lectura_actual:   Number.parseFloat(row.lectura_actual),
    consumo:          Number.parseFloat(row.consumo),
    cuota_base:       Number.parseFloat(row.cuota_base),
    costo_consumo:    Number.parseFloat(row.costo_consumo),
    total:            Number.parseFloat(row.total),
    estado:           row.estado,
    fecha_emision:    row.fecha_emision
  };
};

export const ReceiptModel = {
  /**
   * Crea un recibo dentro de una transacción.
   * Devuelve el recibo creado o lanza error si ya existe (UNIQUE).
   */
  async create(
    { cuenta_id, periodo, lectura_anterior, lectura_actual, consumo, cuota_base, costo_consumo, total, id_tarifa = null },
    executor = query
  ) {
    const sql = `
      INSERT INTO recibos
        (cuenta_id, periodo, lectura_anterior, lectura_actual, consumo, cuota_base, costo_consumo, total, id_tarifa)
      VALUES ($1, $2, $3::NUMERIC, $4::NUMERIC, $5::NUMERIC, $6::NUMERIC, $7::NUMERIC, $8::NUMERIC, $9)
      RETURNING *
    `;
    const result = await executor(sql, [
      cuenta_id, periodo,
      lectura_anterior, lectura_actual,
      consumo,
      cuota_base, costo_consumo, total,
      id_tarifa
    ]);
    return result.rows[0];
  },

  /**
   * Recibos de una cuenta específica (usuario autenticado)
   */
  async findByAccount(cuenta_id, executor = query) {
    const sql = `
      SELECT r.*, c.numero_cuenta, u.nombre_completo AS titular
      FROM   recibos r
      JOIN   cuentas c ON c.id_cuenta = r.cuenta_id
      LEFT JOIN usuarios u ON u.id_usuario = c.usuario_id
      WHERE  r.cuenta_id = $1 OR replace(replace(c.numero_cuenta, '-', ''), ' ', '') = (SELECT replace(replace(numero_cuenta, '-', ''), ' ', '') FROM cuentas WHERE id_cuenta = $1)
      ORDER  BY r.periodo DESC, r.fecha_emision DESC, r.id_recibo DESC
    `;
    const result = await executor(sql, [cuenta_id]);
    return result.rows;
  },

  /**
   * Todos los recibos (panel administrador)
   */
  async findAll(executor = query) {
    const sql = `
      SELECT r.*, c.numero_cuenta, u.nombre_completo AS titular
      FROM   recibos r
      JOIN   cuentas c ON c.id_cuenta = r.cuenta_id
      LEFT JOIN usuarios u ON u.id_usuario = c.usuario_id
      ORDER  BY r.fecha_emision DESC, r.id_recibo DESC
    `;
    const result = await executor(sql);
    return result.rows;
  },

  /**
   * Busca recibo por ID
   */
  async findById(id_recibo, executor = query) {
    const sql = `
      SELECT r.*, c.numero_cuenta, u.nombre_completo AS titular
      FROM   recibos r
      JOIN   cuentas c ON c.id_cuenta = r.cuenta_id
      LEFT JOIN usuarios u ON u.id_usuario = c.usuario_id
      WHERE  r.id_recibo = $1
      LIMIT  1
    `;
    const result = await executor(sql, [Number.parseInt(id_recibo, 10)]);
    return result.rows[0] || null;
  },

  /**
   * Comprueba si ya existe un recibo para (cuenta_id, periodo)
   */
  async existsForPeriod(cuenta_id, periodo, executor = query) {
    const sql = `
      SELECT 1 FROM recibos
      WHERE cuenta_id = $1 AND periodo = $2
      LIMIT 1
    `;
    const result = await executor(sql, [cuenta_id, periodo]);
    return result.rows.length > 0;
  },

  /**
   * Actualiza un recibo existente para una cuenta y periodo
   */
  async updateForPeriod(
    { cuenta_id, periodo, lectura_anterior, lectura_actual, consumo, cuota_base, costo_consumo, total, id_tarifa = null },
    executor = query
  ) {
    const sql = `
      UPDATE recibos
      SET lectura_anterior = $1::NUMERIC,
          lectura_actual   = $2::NUMERIC,
          consumo          = $3::NUMERIC,
          cuota_base       = $4::NUMERIC,
          costo_consumo    = $5::NUMERIC,
          total            = $6::NUMERIC,
          id_tarifa        = $7,
          fecha_emision    = CURRENT_TIMESTAMP
      WHERE cuenta_id = $8 AND periodo = $9
      RETURNING *
    `;
    const result = await executor(sql, [
      lectura_anterior, lectura_actual,
      consumo, cuota_base, costo_consumo, total,
      id_tarifa,
      cuenta_id, periodo
    ]);
    return result.rows[0];
  },

  /**
   * Última lectura registrada de una cuenta (para prellenar lectura_anterior)
   */
  async getLastReading(numero_cuenta, executor = query) {
    const sql = `
      SELECT r.lectura_actual AS ultima_lectura, r.periodo AS ultimo_periodo
      FROM   recibos r
      JOIN   cuentas c ON c.id_cuenta = r.cuenta_id
      LEFT JOIN usuarios u ON u.id_usuario = c.usuario_id
      WHERE  c.numero_cuenta = $1
         OR  replace(replace(c.numero_cuenta, '-', ''), ' ', '') = replace(replace($1::text, '-', ''), ' ', '')
         OR  u.numero_cuenta = $1
         OR  replace(replace(u.numero_cuenta, '-', ''), ' ', '') = replace(replace($1::text, '-', ''), ' ', '')
      ORDER  BY r.periodo DESC, r.fecha_emision DESC, r.id_recibo DESC
    `;
    const result = await executor(sql, [numero_cuenta]);
    return result.rows[0] || null;
  },

  /**
   * Marca un recibo como Pagado
   */
  async markAsPaid(id_recibo, executor = query) {
    const sql = `
      UPDATE recibos
      SET estado = 'Pagado'
      WHERE id_recibo = $1
      RETURNING *
    `;
    const result = await executor(sql, [Number.parseInt(id_recibo, 10)]);
    return result.rows[0] || null;
  }
};

export const TarifaModel = {
  /**
   * Obtiene la tarifa activa más reciente (configurable)
   */
  async getActive(executor = query) {
    const sql = `
      SELECT * FROM tarifas
      WHERE activa = TRUE
      ORDER BY vigente_desde DESC
      LIMIT 1
    `;
    const result = await executor(sql);
    return result.rows[0] || null;
  },

  async getAll(executor = query) {
    const sql = `SELECT * FROM tarifas ORDER BY vigente_desde DESC`;
    const result = await executor(sql);
    return result.rows;
  },

  async create({ cuota_base, precio_m3, descripcion = '', vigente_desde = null }, executor = query) {
    const sql = `
      INSERT INTO tarifas (cuota_base, precio_m3, descripcion, vigente_desde)
      VALUES ($1::NUMERIC, $2::NUMERIC, $3, COALESCE($4::DATE, CURRENT_DATE))
      RETURNING *
    `;
    const result = await executor(sql, [cuota_base, precio_m3, descripcion, vigente_desde]);
    return result.rows[0];
  }
};

export default { ReceiptModel, TarifaModel, formatReceiptDTO, RECEIPT_STATES };
