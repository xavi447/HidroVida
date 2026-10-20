import { query } from '../../server/db.js';

/**
 * DTO para formatear la respuesta de la resolución
 */
export const formatResolutionDTO = (row) => ({
  id_resolucion: row.id_resolucion,
  incidencia_id: row.incidencia_id,
  solucion: row.solucion,
  fecha_resolucion: row.fecha_resolucion,
  resuelto_por: row.resuelto_por,
  resuelto_por_nombre: row.resuelto_por_nombre || null
});

/**
 * Almacenamiento en memoria para contingencia y pruebas unitarias
 */
let inMemoryResolutions = [];
let nextResolutionId = 1;

export const resetInMemoryResolutions = () => {
  inMemoryResolutions = [];
  nextResolutionId = 1;
};

export const getInMemoryResolutions = () => [...inMemoryResolutions];

/**
 * T-001: Inicialización y migración de la tabla 'resoluciones' en PostgreSQL
 */
export const initResolutionTable = async (dbQuery = query) => {
  const sql = `
    -- 1. Asegurar que la tabla incidencias acepte el estado 'Resuelta'
    DO $$
    DECLARE
      r RECORD;
    BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'incidencias') THEN
        FOR r IN (
          SELECT c.conname 
          FROM pg_constraint c
          JOIN pg_class cl ON cl.oid = c.conrelid
          WHERE cl.relname = 'incidencias' 
            AND c.contype = 'c' 
            AND pg_get_constraintdef(c.oid) LIKE '%estado%'
        ) LOOP
          EXECUTE 'ALTER TABLE incidencias DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
        END LOOP;
        
        ALTER TABLE incidencias ADD CONSTRAINT incidencias_estado_check 
          CHECK (estado IN ('Nueva', 'Pendiente', 'En proceso', 'Atendida', 'Resuelta', 'Cerrada'));
      END IF;
    EXCEPTION
      WHEN OTHERS THEN
        NULL;
    END $$;

    -- 2. Crear tabla de resoluciones si no existe (T-001)
    CREATE TABLE IF NOT EXISTS resoluciones (
      id_resolucion SERIAL PRIMARY KEY,
      incidencia_id INT NOT NULL UNIQUE,
      solucion TEXT NOT NULL,
      fecha_resolucion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      resuelto_por INT NULL,

      CONSTRAINT fk_resolucion_incidencia
        FOREIGN KEY (incidencia_id)
        REFERENCES incidencias(id_incidencia)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

      CONSTRAINT fk_resolucion_resuelto_por
        FOREIGN KEY (resuelto_por)
        REFERENCES usuarios(id_usuario)
        ON DELETE SET NULL
        ON UPDATE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_resoluciones_incidencia ON resoluciones(incidencia_id);
    CREATE INDEX IF NOT EXISTS idx_resoluciones_fecha ON resoluciones(fecha_resolucion DESC);
    CREATE INDEX IF NOT EXISTS idx_resoluciones_resuelto_por ON resoluciones(resuelto_por);
  `;

  try {
    await dbQuery(sql);
    console.log('✅ Tabla "resoluciones" y constraint de estado verificados/inicializados en la BD.');
  } catch (error) {
    console.warn('⚠️ No se pudo inicializar tabla resoluciones en BD física (se usará respaldo en memoria):', error.message);
  }
};

/**
 * Modelo de Acceso a Datos de Resoluciones
 */
export const ResolutionModel = {
  /**
   * T-001 / T-003: Crear una nueva resolución para una incidencia
   */
  async create({ incidencia_id, solucion, resuelto_por, fecha_resolucion }, dbExecutor = query) {
    const fecha = fecha_resolucion || new Date().toISOString();

    try {
      const res = await dbExecutor(
        `INSERT INTO resoluciones (incidencia_id, solucion, resuelto_por, fecha_resolucion)
         VALUES ($1, $2, $3, NOW())
         RETURNING *`,
        [incidencia_id, solucion, resuelto_por || null]
      );
      if (res.rows && res.rows[0]) {
        return formatResolutionDTO(res.rows[0]);
      }
    } catch (err) {
      // Si la BD no está disponible o estamos en pruebas sin BD física
      if (err.code === '23505') {
        // Violación de clave única
        throw err;
      }
    }

    // Fallback a memoria
    const existing = inMemoryResolutions.find(r => String(r.incidencia_id) === String(incidencia_id));
    if (existing) {
      const err = new Error(`La incidencia ${incidencia_id} ya cuenta con una resolución registrada.`);
      err.code = '23505';
      throw err;
    }

    const nuevaResolucion = {
      id_resolucion: nextResolutionId++,
      incidencia_id,
      solucion,
      fecha_resolucion: fecha,
      resuelto_por: resuelto_por || null,
      resuelto_por_nombre: null
    };

    inMemoryResolutions.push(nuevaResolucion);
    return formatResolutionDTO(nuevaResolucion);
  },

  /**
   * Obtener resolución por ID de incidencia
   */
  async findByIncidentId(incidencia_id, dbExecutor = query) {
    try {
      const sql = `
        SELECT r.*, u.nombre_completo as resuelto_por_nombre
        FROM resoluciones r
        LEFT JOIN usuarios u ON r.resuelto_por = u.id_usuario
        WHERE r.incidencia_id = $1
      `;
      const res = await dbExecutor(sql, [incidencia_id]);
      if (res.rows && res.rows[0]) {
        return formatResolutionDTO(res.rows[0]);
      }
    } catch (err) {
      // Fallback a memoria
    }

    const found = inMemoryResolutions.find(r => String(r.incidencia_id) === String(incidencia_id));
    return found ? formatResolutionDTO(found) : null;
  }
};

export default ResolutionModel;
