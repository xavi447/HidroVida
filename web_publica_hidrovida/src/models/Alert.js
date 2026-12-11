import { query } from '../../server/db.js';

/**
 * Catálogo oficial de niveles de severidad de alerta (Enum)
 */
export const ALERT_LEVELS = Object.freeze({
  ALTA: 'ALTA',
  MEDIA: 'MEDIA',
  BAJA: 'BAJA',
  INFO: 'INFO'
});

/**
 * Mapeo de códigos de color y severidades permitidas
 */
export const ALERT_LEVEL_COLORS = Object.freeze({
  red: 'ALTA',
  yellow: 'MEDIA',
  blue: 'BAJA',
  green: 'INFO'
});

/**
 * Catálogo de niveles de alerta válidos (acepta nombres y códigos de color del sistema)
 */
export const CATALOGO_NIVELES_ALERTA = Object.freeze([
  'ALTA',
  'MEDIA',
  'BAJA',
  'INFO',
  'red',
  'yellow',
  'blue',
  'green'
]);

/**
 * Catálogo de zonas permitidas en el sistema HidroVida
 */
export const CATALOGO_ZONAS = Object.freeze([
  'Centro',
  'Norte',
  'Sur',
  'Oriente',
  'Occidente',
  'Administración',
  'Sector Norte',
  'Sector Sur',
  'Sector Este',
  'Sector Centro',
  'Sector Oriente',
  'Sector Occidente',
  'Zona Norte',
  'Zona Sur',
  'Zona Este',
  'Zona Centro',
  'Zona Oriente',
  'Zona Occidente',
  'Todo el cantón',
  'Comunidad Central'
]);

/**
 * Prioridad de ordenamiento por nivel/color de alerta
 */
export const LEVEL_PRIORITY = Object.freeze({
  ALTA: 1,
  red: 1,
  MEDIA: 2,
  yellow: 2,
  BAJA: 3,
  blue: 3,
  INFO: 4,
  green: 4
});

/**
 * Normaliza y obtiene el nivel y color representativo
 */
export const normalizeAlertLevel = (tipo) => {
  const t = String(tipo || '').trim().toLowerCase();
  if (t === 'red' || t === 'alta') return { severity: 'ALTA', color: 'red', priority: 1 };
  if (t === 'yellow' || t === 'media') return { severity: 'MEDIA', color: 'yellow', priority: 2 };
  if (t === 'blue' || t === 'baja') return { severity: 'BAJA', color: 'blue', priority: 3 };
  if (t === 'green' || t === 'info' || t === 'informativa') return { severity: 'INFO', color: 'green', priority: 4 };
  return { severity: String(tipo).toUpperCase(), color: 'blue', priority: 5 };
};

/**
 * Estado en memoria de respaldo para ambientes de prueba o contingencia sin conexión a PostgreSQL
 */
const inMemoryAlerts = [];
let nextAlertId = 100;

/**
 * Inicialización y migración de la tabla 'alertas' en PostgreSQL
 */
export const initAlertTable = async (dbQuery = query) => {
  const sql = `
    CREATE TABLE IF NOT EXISTS alertas (
      id_alerta SERIAL PRIMARY KEY,
      tipo_alerta VARCHAR(50) NOT NULL,
      zona_afectada VARCHAR(100) NOT NULL,
      titulo VARCHAR(255) NOT NULL,
      fecha_evento DATE NOT NULL,
      hora_inicio VARCHAR(10) NOT NULL,
      motivo VARCHAR(255) NOT NULL,
      descripcion TEXT,
      estado VARCHAR(20) NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'inactiva')),
      visible_publico BOOLEAN NOT NULL DEFAULT TRUE,
      fecha_publicacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      creado_por INT NULL REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_alertas_estado ON alertas(estado);
    CREATE INDEX IF NOT EXISTS idx_alertas_visible_publico ON alertas(visible_publico);
    CREATE INDEX IF NOT EXISTS idx_alertas_fecha_evento ON alertas(fecha_evento);
  `;
  try {
    await dbQuery(sql);
    console.log('✅ Tabla "alertas" e índices verificados/inicializados en la BD.');
  } catch (error) {
    console.warn('⚠️ No se pudo inicializar tabla alertas en BD física (se usará respaldo en memoria si la BD no está disponible):', error.message);
  }
};

/**
 * DTO para formateo consistente de alertas
 */
export const formatAlertDTO = (row, isPublic = false) => {
  if (!row) return null;
  const levelInfo = normalizeAlertLevel(row.tipo_alerta);

  const baseDTO = {
    id: row.id_alerta || row.id,
    id_alerta: row.id_alerta || row.id,
    tipo: levelInfo.color,
    tipo_alerta: row.tipo_alerta,
    severity: levelInfo.severity,
    titulo: row.titulo,
    zona: row.zona_afectada,
    zona_afectada: row.zona_afectada,
    fecha: typeof row.fecha_evento === 'object' && row.fecha_evento instanceof Date
      ? row.fecha_evento.toISOString().split('T')[0]
      : String(row.fecha_evento).split('T')[0],
    fecha_evento: typeof row.fecha_evento === 'object' && row.fecha_evento instanceof Date
      ? row.fecha_evento.toISOString().split('T')[0]
      : String(row.fecha_evento).split('T')[0],
    hora: row.hora_inicio,
    hora_inicio: row.hora_inicio,
    motivo: row.motivo,
    descripcion: row.descripcion || '',
    estado: row.estado,
    visible_publico: row.visible_publico,
    fecha_publicacion: row.fecha_publicacion
  };

  if (isPublic) {
    // DTO reducido para consulta pública: excluye campos administrativos (creado_por, etc.)
    const { creado_por, ...publicDTO } = baseDTO;
    return publicDTO;
  }

  return {
    ...baseDTO,
    creado_por: row.creado_por || null
  };
};

export const AlertModel = {
  /**
   * Crear nueva alerta en la base de datos
   */
  async create({
    tipo_alerta,
    zona_afectada,
    titulo,
    fecha_evento,
    hora_inicio,
    motivo,
    descripcion = '',
    estado = 'activa',
    visible_publico = true,
    creado_por = null
  }, executor = query) {
    const cleanFecha = String(fecha_evento).split('T')[0];

    try {
      const sql = `
        INSERT INTO alertas (
          tipo_alerta,
          zona_afectada,
          titulo,
          fecha_evento,
          hora_inicio,
          motivo,
          descripcion,
          estado,
          visible_publico,
          creado_por
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `;
      const result = await executor(sql, [
        tipo_alerta,
        zona_afectada,
        titulo,
        cleanFecha,
        hora_inicio,
        motivo,
        descripcion,
        estado,
        visible_publico,
        creado_por
      ]);
      const created = result.rows[0];
      // Sincronizar respaldo en memoria
      inMemoryAlerts.unshift(created);
      return created;
    } catch (dbError) {
      // Fallback en memoria si la BD no responde
      const newAlert = {
        id_alerta: nextAlertId++,
        tipo_alerta,
        zona_afectada,
        titulo,
        fecha_evento: cleanFecha,
        hora_inicio,
        motivo,
        descripcion,
        estado,
        visible_publico,
        fecha_publicacion: new Date().toISOString(),
        creado_por
      };
      inMemoryAlerts.unshift(newAlert);
      return newAlert;
    }
  },

  /**
   * Consulta alertas activas ordenadas por nivel de severidad y fecha
   */
  async findActive(executor = query) {
    try {
      const sql = `
        SELECT * FROM alertas
        WHERE estado = 'activa'
        ORDER BY 
          CASE 
            WHEN UPPER(tipo_alerta) IN ('ALTA', 'RED') THEN 1
            WHEN UPPER(tipo_alerta) IN ('MEDIA', 'YELLOW') THEN 2
            WHEN UPPER(tipo_alerta) IN ('BAJA', 'BLUE') THEN 3
            ELSE 4
          END ASC,
          fecha_publicacion DESC,
          fecha_evento DESC
      `;
      const result = await executor(sql);
      return result.rows;
    } catch (dbError) {
      return inMemoryAlerts
        .filter((a) => a.estado === 'activa')
        .sort((a, b) => {
          const prioA = LEVEL_PRIORITY[a.tipo_alerta] || LEVEL_PRIORITY[a.tipo_alerta.toUpperCase()] || 5;
          const prioB = LEVEL_PRIORITY[b.tipo_alerta] || LEVEL_PRIORITY[b.tipo_alerta.toUpperCase()] || 5;
          if (prioA !== prioB) return prioA - prioB;
          return new Date(b.fecha_publicacion || b.fecha_evento) - new Date(a.fecha_publicacion || a.fecha_evento);
        });
    }
  },

  /**
   * Consulta alertas públicas (activas y con visible_publico = true)
   */
  async findPublic(executor = query) {
    try {
      const sql = `
        SELECT * FROM alertas
        WHERE estado = 'activa' AND visible_publico = TRUE
        ORDER BY 
          CASE 
            WHEN UPPER(tipo_alerta) IN ('ALTA', 'RED') THEN 1
            WHEN UPPER(tipo_alerta) IN ('MEDIA', 'YELLOW') THEN 2
            WHEN UPPER(tipo_alerta) IN ('BAJA', 'BLUE') THEN 3
            ELSE 4
          END ASC,
          fecha_publicacion DESC,
          fecha_evento DESC
      `;
      const result = await executor(sql);
      return result.rows;
    } catch (dbError) {
      return inMemoryAlerts
        .filter((a) => a.estado === 'activa' && a.visible_publico === true)
        .sort((a, b) => {
          const prioA = LEVEL_PRIORITY[a.tipo_alerta] || LEVEL_PRIORITY[a.tipo_alerta.toUpperCase()] || 5;
          const prioB = LEVEL_PRIORITY[b.tipo_alerta] || LEVEL_PRIORITY[b.tipo_alerta.toUpperCase()] || 5;
          if (prioA !== prioB) return prioA - prioB;
          return new Date(a.fecha_evento) - new Date(b.fecha_evento);
        });
    }
  },

  /**
   * Consulta todas las alertas (panel administrativo)
   */
  async findAll(executor = query) {
    try {
      const sql = `SELECT * FROM alertas ORDER BY fecha_publicacion DESC`;
      const result = await executor(sql);
      return result.rows;
    } catch (dbError) {
      return [...inMemoryAlerts];
    }
  },

  /**
   * Busca alerta por ID
   */
  async findById(id, executor = query) {
    const alertId = Number.parseInt(id, 10);
    try {
      const sql = `SELECT * FROM alertas WHERE id_alerta = $1 LIMIT 1`;
      const result = await executor(sql, [alertId]);
      return result.rows[0] || null;
    } catch (dbError) {
      return inMemoryAlerts.find((a) => (a.id_alerta || a.id) === alertId) || null;
    }
  },

  /**
   * Desactiva una alerta (Soft Delete: cambia estado a 'inactiva')
   */
  async deactivate(id, executor = query) {
    const alertId = Number.parseInt(id, 10);
    try {
      const sql = `
        UPDATE alertas 
        SET estado = 'inactiva' 
        WHERE id_alerta = $1 
        RETURNING *
      `;
      const result = await executor(sql, [alertId]);
      const updated = result.rows[0] || null;
      if (updated) {
        const memIdx = inMemoryAlerts.findIndex((a) => (a.id_alerta || a.id) === alertId);
        if (memIdx !== -1) inMemoryAlerts[memIdx].estado = 'inactiva';
      }
      return updated;
    } catch (dbError) {
      const memAlert = inMemoryAlerts.find((a) => (a.id_alerta || a.id) === alertId);
      if (memAlert) {
        memAlert.estado = 'inactiva';
        return memAlert;
      }
      return null;
    }
  },

  /**
   * Elimina una alerta por ID
   */
  async delete(id, executor = query) {
    const alertId = Number.parseInt(id, 10);
    try {
      const sql = `DELETE FROM alertas WHERE id_alerta = $1 RETURNING *`;
      const result = await executor(sql, [alertId]);
      const deleted = result.rows[0] || null;
      const memIdx = inMemoryAlerts.findIndex((a) => (a.id_alerta || a.id) === alertId);
      if (memIdx !== -1) inMemoryAlerts.splice(memIdx, 1);
      return deleted;
    } catch (dbError) {
      const memIdx = inMemoryAlerts.findIndex((a) => (a.id_alerta || a.id) === alertId);
      if (memIdx !== -1) {
        const deleted = inMemoryAlerts[memIdx];
        inMemoryAlerts.splice(memIdx, 1);
        return deleted;
      }
      return null;
    }
  },

  /**
   * Método de ayuda para reiniciar memoria en tests
   */
  _resetMemoryStore(initial = []) {
    inMemoryAlerts.length = 0;
    if (Array.isArray(initial)) {
      inMemoryAlerts.push(...initial);
    }
  }
};

export default AlertModel;
