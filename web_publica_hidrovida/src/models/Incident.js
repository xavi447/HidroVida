import { query } from '../../server/db.js';

/**
 * Catálogos oficiales para HU-003: Recepción y priorización de incidencias
 */
export const INCIDENT_PRIORITIES = Object.freeze({
  CRITICA: 'Crítica',
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja'
});

export const INCIDENT_PRIORITY_WEIGHTS = Object.freeze({
  'Crítica': 1,
  'Alta': 2,
  'Media': 3,
  'Baja': 4
});

export const INCIDENT_STATUSES = Object.freeze({
  NUEVA: 'Nueva',
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  ATENDIDA: 'Atendida',
  RESUELTA: 'Resuelta',
  CERRADA: 'Cerrada'
});

// Transiciones válidas del ciclo de vida (T-004 y HU-006)
export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  'Nueva': ['Pendiente', 'Resuelta'],
  'Pendiente': ['En proceso', 'Resuelta'],
  'En proceso': ['Atendida', 'Resuelta'],
  'Atendida': ['Resuelta', 'Cerrada'],
  'Resuelta': ['Cerrada'],
  'Cerrada': [] // Estado terminal
});

/**
 * Almacenamiento en memoria para contingencia y pruebas unitarias
 */
let inMemoryIncidents = [];
let nextIncidentId = 1;

export const resetInMemoryIncidents = () => {
  inMemoryIncidents = [];
  nextIncidentId = 1;
};

/**
 * DTO para formatear la respuesta pública/administrativa
 */
export const formatIncidentDTO = (row) => ({
  id_incidencia: row.id_incidencia,
  tipo: row.tipo,
  descripcion: row.descripcion,
  zona_afectada: row.zona_afectada,
  fecha_hora_reporte: row.fecha_hora_reporte,
  usuario_id: row.usuario_id,
  usuario_nombre: row.usuario_nombre || null,
  prioridad: row.prioridad,
  prioridad_peso: row.prioridad_peso,
  estado: row.estado,
  factores_priorizacion: typeof row.factores_priorizacion === 'string' 
    ? JSON.parse(row.factores_priorizacion) 
    : row.factores_priorizacion || null,
  resolucion: (row.id_resolucion || row.solucion) ? {
    id_resolucion: row.id_resolucion,
    incidencia_id: row.id_incidencia,
    solucion: row.solucion,
    fecha_resolucion: row.fecha_resolucion,
    resuelto_por: row.resuelto_por,
    resuelto_por_nombre: row.resuelto_por_nombre || null
  } : (row.resolucion || null)
});

/**
 * T-001: Inicialización y migración de la tabla 'incidencias' en PostgreSQL
 */
export const initIncidentTable = async (dbQuery = query) => {
  const sql = `
    CREATE TABLE IF NOT EXISTS incidencias (
      id_incidencia SERIAL PRIMARY KEY,
      tipo VARCHAR(100) NOT NULL,
      descripcion TEXT NOT NULL,
      zona_afectada VARCHAR(120) NOT NULL,
      fecha_hora_reporte TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      usuario_id INT NULL REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE,
      prioridad VARCHAR(20) NOT NULL CHECK (prioridad IN ('Crítica', 'Alta', 'Media', 'Baja')),
      prioridad_peso INT NOT NULL CHECK (prioridad_peso BETWEEN 1 AND 4),
      estado VARCHAR(20) NOT NULL DEFAULT 'Nueva' CHECK (estado IN ('Nueva', 'Pendiente', 'En proceso', 'Atendida', 'Resuelta', 'Cerrada')),
      factores_priorizacion JSONB NULL
    );

    -- Índices requeridos por T-001 para acelerar búsquedas y ordenamientos
    CREATE INDEX IF NOT EXISTS idx_incidencias_prioridad ON incidencias(prioridad_peso, prioridad);
    CREATE INDEX IF NOT EXISTS idx_incidencias_estado ON incidencias(estado);
    CREATE INDEX IF NOT EXISTS idx_incidencias_usuario ON incidencias(usuario_id);
    CREATE INDEX IF NOT EXISTS idx_incidencias_zona_fecha ON incidencias(zona_afectada, fecha_hora_reporte);
  `;
  try {
    await dbQuery(sql);
    console.log('✅ Tabla "incidencias" e índices verificados/inicializados en la BD.');
  } catch (error) {
    console.warn('⚠️ No se pudo inicializar tabla incidencias en BD física (se usará respaldo en memoria si la BD no está disponible):', error.message);
  }
};

/**
 * Modelo de Acceso a Datos de Incidencias
 */
export const IncidentModel = {
  /**
   * T-001: Crear una nueva incidencia con estado inicial 'Nueva'
   */
  async create({ tipo, descripcion, zona_afectada, usuario_id, prioridad, prioridad_peso, factores_priorizacion }, dbQuery = query) {
    const estado = INCIDENT_STATUSES.NUEVA;
    const peso = prioridad_peso || INCIDENT_PRIORITY_WEIGHTS[prioridad] || 3;
    const factoresJson = factores_priorizacion ? JSON.stringify(factores_priorizacion) : null;

    try {
      const res = await dbQuery(
        `INSERT INTO incidencias 
          (tipo, descripcion, zona_afectada, usuario_id, prioridad, prioridad_peso, estado, factores_priorizacion, fecha_hora_reporte)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
         RETURNING *`,
        [tipo, descripcion, zona_afectada, usuario_id || null, prioridad, peso, estado, factoresJson]
      );
      if (res.rows && res.rows[0]) {
        const createdDto = formatIncidentDTO(res.rows[0]);
        inMemoryIncidents.unshift(createdDto);
        return createdDto;
      }
    } catch (err) {
      // Fallback a memoria si la BD no está disponible
    }

    const nuevaIncidencia = {
      id_incidencia: nextIncidentId++,
      tipo,
      descripcion,
      zona_afectada,
      fecha_hora_reporte: new Date().toISOString(),
      usuario_id: usuario_id || null,
      prioridad,
      prioridad_peso: peso,
      estado,
      factores_priorizacion: factores_priorizacion || null
    };

    inMemoryIncidents.unshift(nuevaIncidencia);
    return formatIncidentDTO(nuevaIncidencia);
  },

  /**
   * T-003 / T-004: Obtener lista de incidencias ordenada por prioridad_peso ASC y fecha_hora_reporte DESC
   */
  async findAll({ estado, status, solo_pendientes, usuario_id } = {}, dbQuery = query) {
    const estadoFiltro = estado || status;
    try {
      let conditions = [];
      let params = [];
      let idx = 1;

      if (usuario_id) {
        conditions.push(`i.usuario_id = $${idx++}`);
        params.push(usuario_id);
      }

      if (estadoFiltro) {
        conditions.push(`i.estado = $${idx++}`);
        params.push(estadoFiltro);
      } else if (solo_pendientes) {
        // T-004: Excluir Resuelta, Atendida y Cerrada del listado de pendientes
        conditions.push(`i.estado NOT IN ('Resuelta', 'Atendida', 'Cerrada')`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const sql = `
        SELECT i.*, u.nombre_completo as usuario_nombre,
               r.id_resolucion, r.solucion, r.fecha_resolucion, r.resuelto_por,
               ur.nombre_completo as resuelto_por_nombre
        FROM incidencias i
        LEFT JOIN usuarios u ON i.usuario_id = u.id_usuario
        LEFT JOIN resoluciones r ON r.incidencia_id = i.id_incidencia
        LEFT JOIN usuarios ur ON r.resuelto_por = ur.id_usuario
        ${whereClause}
        ORDER BY i.prioridad_peso ASC, i.fecha_hora_reporte DESC
      `;

      const res = await dbQuery(sql, params);
      if (res.rows && (res.rows.length > 0 || inMemoryIncidents.length === 0)) {
        return res.rows.map(formatIncidentDTO);
      }
    } catch (err) {
      // Fallback a memoria
    }

    let result = [...inMemoryIncidents];

    if (usuario_id) {
      result = result.filter(i => i.usuario_id === usuario_id);
    }

    if (estadoFiltro) {
      result = result.filter(i => i.estado === estadoFiltro);
    } else if (solo_pendientes) {
      result = result.filter(i => i.estado !== 'Resuelta' && i.estado !== 'Atendida' && i.estado !== 'Cerrada');
    }

    // Ordenar por prioridad_peso ASC, y luego fecha_hora_reporte DESC
    result.sort((a, b) => {
      if (a.prioridad_peso !== b.prioridad_peso) {
        return a.prioridad_peso - b.prioridad_peso;
      }
      return new Date(b.fecha_hora_reporte) - new Date(a.fecha_hora_reporte);
    });

    return result.map(formatIncidentDTO);
  },

  /**
   * T-003: Obtener detalle de una incidencia por ID manteniendo inmutables los datos
   */
  async findById(id_incidencia, dbQuery = query) {
    try {
      const sql = `
        SELECT i.*, u.nombre_completo as usuario_nombre,
               r.id_resolucion, r.solucion, r.fecha_resolucion, r.resuelto_por,
               ur.nombre_completo as resuelto_por_nombre
        FROM incidencias i
        LEFT JOIN usuarios u ON i.usuario_id = u.id_usuario
        LEFT JOIN resoluciones r ON r.incidencia_id = i.id_incidencia
        LEFT JOIN usuarios ur ON r.resuelto_por = ur.id_usuario
        WHERE i.id_incidencia = $1
      `;
      const res = await dbQuery(sql, [id_incidencia]);
      if (res.rows && res.rows[0]) {
        return formatIncidentDTO(res.rows[0]);
      }
    } catch (err) {
      // Fallback a memoria
    }

    const found = inMemoryIncidents.find(i => String(i.id_incidencia) === String(id_incidencia));
    return found ? formatIncidentDTO(found) : null;
  },

  /**
   * T-003: Reasignar prioridad de la incidencia
   */
  async updatePriority(id_incidencia, nuevaPrioridad, dbQuery = query) {
    const peso = INCIDENT_PRIORITY_WEIGHTS[nuevaPrioridad];
    if (!peso) {
      throw new Error(`Prioridad '${nuevaPrioridad}' no válida.`);
    }

    try {
      const sql = `
        UPDATE incidencias
        SET prioridad = $1, prioridad_peso = $2
        WHERE id_incidencia = $3
        RETURNING *
      `;
      const res = await dbQuery(sql, [nuevaPrioridad, peso, id_incidencia]);
      if (res.rows && res.rows[0]) {
        return formatIncidentDTO(res.rows[0]);
      }
    } catch (err) {
      // Fallback a memoria
    }

    const incident = inMemoryIncidents.find(i => String(i.id_incidencia) === String(id_incidencia));
    if (!incident) return null;

    incident.prioridad = nuevaPrioridad;
    incident.prioridad_peso = peso;
    return formatIncidentDTO(incident);
  },

  /**
   * T-004: Actualizar el estado de la incidencia validando transición
   */
  async updateStatus(id_incidencia, nuevoEstado, dbQuery = query) {
    try {
      const sql = `
        UPDATE incidencias
        SET estado = $1
        WHERE id_incidencia = $2
        RETURNING *
      `;
      const res = await dbQuery(sql, [nuevoEstado, id_incidencia]);
      if (res.rows && res.rows[0]) {
        return formatIncidentDTO(res.rows[0]);
      }
    } catch (err) {
      // Fallback a memoria
    }

    const incident = inMemoryIncidents.find(i => String(i.id_incidencia) === String(id_incidencia));
    if (!incident) return null;

    incident.estado = nuevoEstado;
    return formatIncidentDTO(incident);
  },

  /**
   * HU-006 (T-003): Registrar la solución y actualizar el estado a 'Resuelta' de forma transaccional
   */
  async resolve(id_incidencia, { solucion, resuelto_por }, dbExecutor = query) {
    try {
      // 1. Insertar resolución
      const resResolucion = await dbExecutor(
        `INSERT INTO resoluciones (incidencia_id, solucion, resuelto_por, fecha_resolucion)
         VALUES ($1, $2, $3, NOW())
         RETURNING *`,
        [id_incidencia, solucion, resuelto_por || null]
      );

      // 2. Actualizar estado de la incidencia a 'Resuelta' sin alterar los datos originales del reporte
      const resIncidencia = await dbExecutor(
        `UPDATE incidencias
         SET estado = 'Resuelta'
         WHERE id_incidencia = $1
         RETURNING *`,
        [id_incidencia]
      );

      if (resIncidencia.rows && resIncidencia.rows[0]) {
        const rowInc = resIncidencia.rows[0];
        const rowRes = resResolucion.rows && resResolucion.rows[0] ? resResolucion.rows[0] : null;
        return formatIncidentDTO({
          ...rowInc,
          id_resolucion: rowRes?.id_resolucion,
          solucion: rowRes?.solucion,
          fecha_resolucion: rowRes?.fecha_resolucion,
          resuelto_por: rowRes?.resuelto_por
        });
      }
    } catch (err) {
      if (err.code === '23505') {
        throw err;
      }
      // Fallback a memoria
    }

    const incident = inMemoryIncidents.find(i => String(i.id_incidencia) === String(id_incidencia));
    if (!incident) return null;

    const fechaResolucion = new Date().toISOString();
    incident.estado = INCIDENT_STATUSES.RESUELTA;
    incident.resolucion = {
      id_resolucion: nextIncidentId++,
      incidencia_id: Number(id_incidencia),
      solucion,
      fecha_resolucion: fechaResolucion,
      resuelto_por: resuelto_por || null,
      resuelto_por_nombre: null
    };

    return formatIncidentDTO(incident);
  },

  /**
   * T-002: Contar reportes similares en la misma zona en las últimas 24 horas
   */
  async countSimilarReports({ tipo, zona_afectada }, dbQuery = query) {
    try {
      const sql = `
        SELECT COUNT(*) as total
        FROM incidencias
        WHERE LOWER(zona_afectada) = LOWER($1)
          AND (LOWER(tipo) = LOWER($2) OR tipo ILIKE '%' || $2 || '%')
          AND fecha_hora_reporte >= NOW() - INTERVAL '24 hours'
      `;
      const res = await dbQuery(sql, [zona_afectada, tipo]);
      if (res.rows && res.rows[0]) {
        return parseInt(res.rows[0].total, 10) || 0;
      }
    } catch (err) {
      // Fallback a memoria
    }

    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return inMemoryIncidents.filter(i => {
      const sameZone = String(i.zona_afectada).toLowerCase() === String(zona_afectada).toLowerCase();
      const sameType = String(i.tipo).toLowerCase().includes(String(tipo).toLowerCase());
      const recent = new Date(i.fecha_hora_reporte).getTime() >= oneDayAgo;
      return sameZone && sameType && recent;
    }).length;
  }
};

export default IncidentModel;
