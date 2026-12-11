import { IncidentModel } from '../models/Incident.js';
import { calculatePriority } from '../services/prioritization.service.js';
import {
  validateCreateIncidentInput,
  validatePriorityUpdateInput,
  validateStatusTransition,
  validateResolveIncidentInput,
  canResolveIncident
} from '../validators/incident.validator.js';
import { pool } from '../../server/db.js';

/**
 * Registrar una nueva incidencia
 * POST /api/incidents
 */
export const createIncident = async (req, res) => {
  try {
    const { isValid, errors, cleanData } = validateCreateIncidentInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Datos de la incidencia inválidos.',
        details: errors
      });
    }

    // Priorización automática ejecutada al registrar
    const priorityResult = await calculatePriority(cleanData);

    const usuario_id = req.user?.id || null;

    const incident = await IncidentModel.create({
      tipo: cleanData.tipo,
      descripcion: cleanData.descripcion,
      zona_afectada: cleanData.zona_afectada,
      usuario_id,
      prioridad: priorityResult.prioridad,
      prioridad_peso: priorityResult.prioridad_peso,
      factores_priorizacion: priorityResult.factores
    });

    return res.status(201).json({
      message: 'Incidencia registrada exitosamente.',
      incident
    });
  } catch (error) {
    console.error('Error al crear incidencia:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al registrar la incidencia.'
    });
  }
};

/**
 * Listar incidencias con ordenamiento por prioridad y filtros
 * GET /api/incidents
 */
export const getIncidents = async (req, res) => {
  try {
    const isAdmin = String(req.user?.rol || '').toLowerCase() === 'administrador';
    const { estado, status, solo_pendientes, pendientes_atencion } = req.query;

    // El usuario regular solo puede consultar sus propias incidencias
    const filterUserId = isAdmin ? null : req.user?.id;

    // Excluir Resuelta, Atendida y Cerrada si se solicita solo pendientes
    const soloPendientesFlag = solo_pendientes === 'true' || pendientes_atencion === 'true';

    const estadoParam = estado || status;

    const incidents = await IncidentModel.findAll({
      estado: estadoParam ? String(estadoParam).trim() : null,
      solo_pendientes: soloPendientesFlag,
      usuario_id: filterUserId
    });

    return res.status(200).json({
      total: incidents.length,
      incidents
    });
  } catch (error) {
    console.error('Error al consultar incidencias:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno al consultar incidencias.'
    });
  }
};

/**
 * Detalle de incidencia por ID manteniendo inmutabilidad de datos
 * GET /api/incidents/:id
 */
export const getIncidentById = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID de la incidencia debe ser un número entero positivo.'
      });
    }
    const incident = await IncidentModel.findById(id);

    if (!incident) {
      return res.status(404).json({
        code: 'INCIDENT_NOT_FOUND',
        error: 'No se encontró ninguna incidencia con el ID proporcionado.'
      });
    }

    const isAdmin = String(req.user?.rol || '').toLowerCase() === 'administrador';
    
    // Verificación de propietario
    if (!isAdmin && incident.usuario_id && incident.usuario_id !== req.user?.id) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        error: 'No tienes autorización para consultar esta incidencia.'
      });
    }

    return res.status(200).json({ incident });
  } catch (error) {
    console.error('Error al obtener detalle de incidencia:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error al consultar la incidencia.'
    });
  }
};

/**
 * Reasignar prioridad de la incidencia (solo admin)
 * PATCH /api/incidents/:id/priority
 */
export const updateIncidentPriority = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID de la incidencia debe ser un número entero positivo.'
      });
    }
    const { isValid, errors, cleanData } = validatePriorityUpdateInput(req.body);

    if (!isValid) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Datos de prioridad inválidos.',
        details: errors
      });
    }

    const existing = await IncidentModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        code: 'INCIDENT_NOT_FOUND',
        error: 'Incidencia no encontrada.'
      });
    }

    const updated = await IncidentModel.updatePriority(id, cleanData.prioridad);

    return res.status(200).json({
      message: 'Prioridad de la incidencia reasignada exitosamente.',
      incident: updated
    });
  } catch (error) {
    const safeMsg = String(error?.message || '').replace(/[\r\n]/g, ' ');
    console.error('Error al actualizar prioridad:', safeMsg);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error al actualizar la prioridad de la incidencia.'
    });
  }
};

/**
 * Gestión de estados de la incidencia con validación de transiciones (solo admin)
 * PATCH /api/incidents/:id/status
 */
export const updateIncidentStatus = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID de la incidencia debe ser un número entero positivo.'
      });
    }
    const nuevoEstado = String(req.body.estado || '').trim();

    const existing = await IncidentModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        code: 'INCIDENT_NOT_FOUND',
        error: 'Incidencia no encontrada.'
      });
    }

    // Validar transición de estado
    const transitionValidation = validateStatusTransition(existing.estado, nuevoEstado);
    if (!transitionValidation.isValid) {
      return res.status(400).json({
        code: 'INVALID_STATUS_TRANSITION',
        error: transitionValidation.error,
        estado_actual: existing.estado,
        estado_solicitado: nuevoEstado
      });
    }

    const updated = await IncidentModel.updateStatus(id, nuevoEstado);

    return res.status(200).json({
      message: `Estado de la incidencia actualizado a "${nuevoEstado}".`,
      incident: updated
    });
  } catch (error) {
    console.error('Error al actualizar estado:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error al actualizar el estado de la incidencia.'
    });
  }
};

/**
 * Registrar solución y actualizar estado a 'Resuelta' transaccionalmente
 * PATCH /api/incidents/:id/resolve
 */
export const resolveIncident = async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(id) || id <= 0) {
    return res.status(400).json({
      code: 'INVALID_ID',
      error: 'El ID de la incidencia debe ser un número entero positivo.'
    });
  }

  try {
    // 1. Validar descripción de la solución obligatoria y longitud máxima
    const { isValid, errors, cleanData } = validateResolveIncidentInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Datos de la resolución inválidos.',
        details: errors
      });
    }

    // 2. Validar existencia de la incidencia (404)
    const existing = await IncidentModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        code: 'INCIDENT_NOT_FOUND',
        error: 'Incidencia no encontrada.'
      });
    }

    // 3. Validar que el estado permita resolverla y rechazar con 409 si ya está Resuelta o Cerrada
    const resolveValidation = canResolveIncident(existing.estado);
    if (!resolveValidation.canResolve) {
      return res.status(409).json({
        code: resolveValidation.code,
        error: resolveValidation.error,
        estado_actual: existing.estado
      });
    }

    // 4. Registrar la solución y actualizar el estado de forma transaccional
    const resuelto_por = req.user?.id || null;
    let client = null;

    if (pool && typeof pool.connect === 'function') {
      try {
        client = await pool.connect();
      } catch (connErr) {
        client = null;
      }
    }

    if (client) {
      try {
        await client.query('BEGIN');
        const txExecutor = (sql, params) => client.query(sql, params);

        // Guardar solución sin alterar los datos originales del reporte
        const updated = await IncidentModel.resolve(
          id,
          {
            solucion: cleanData.solucion,
            resuelto_por
          },
          txExecutor
        );

        await client.query('COMMIT');

        return res.status(200).json({
          message: 'Incidencia resuelta exitosamente.',
          incident: updated
        });
      } catch (txErr) {
        await client.query('ROLLBACK');
        console.error('Error transaccional al resolver incidencia:', txErr.message);

        // Si es violación de clave única en resoluciones
        if (txErr.code === '23505') {
          return res.status(409).json({
            code: 'INCIDENT_ALREADY_RESOLVED',
            error: 'La incidencia ya cuenta con una resolución registrada.',
            estado_actual: existing.estado
          });
        }

        return res.status(500).json({
          code: 'INTERNAL_ERROR',
          error: 'Error interno del servidor al procesar la resolución de la incidencia.'
        });
      } finally {
        client.release();
      }
    } else {
      // Fallback a almacenamiento en memoria para resiliencia y pruebas unitarias
      try {
        const updated = await IncidentModel.resolve(id, {
          solucion: cleanData.solucion,
          resuelto_por
        });

        return res.status(200).json({
          message: 'Incidencia resuelta exitosamente.',
          incident: updated
        });
      } catch (memErr) {
        if (memErr.code === '23505') {
          return res.status(409).json({
            code: 'INCIDENT_ALREADY_RESOLVED',
            error: memErr.message,
            estado_actual: existing.estado
          });
        }
        throw memErr;
      }
    }
  } catch (error) {
    console.error('Error general al resolver incidencia:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno al resolver la incidencia.'
    });
  }
};

export default {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncidentPriority,
  updateIncidentStatus,
  resolveIncident
};
