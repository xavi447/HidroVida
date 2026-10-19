import { IncidentModel } from '../models/Incident.js';
import { calculatePriority } from '../services/prioritization.service.js';
import {
  validateCreateIncidentInput,
  validatePriorityUpdateInput,
  validateStatusTransition
} from '../validators/incident.validator.js';

/**
 * T-001 / T-002: Registrar una nueva incidencia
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

    // T-002: Priorización automática ejecutada al registrar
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
    console.error('Error al crear incidencia:', error);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al registrar la incidencia.'
    });
  }
};

/**
 * T-003 / T-004 / T-005: Listar incidencias con ordenamiento por prioridad y filtros
 * GET /api/incidents
 */
export const getIncidents = async (req, res) => {
  try {
    const isAdmin = String(req.user?.rol || '').toLowerCase() === 'administrador';
    const { estado, solo_pendientes, pendientes_atencion } = req.query;

    // T-005: El usuario regular solo puede consultar sus propias incidencias
    const filterUserId = isAdmin ? null : req.user?.id;

    // T-004: Excluir Atendida y Cerrada si se solicita solo pendientes
    const soloPendientesFlag = solo_pendientes === 'true' || pendientes_atencion === 'true';

    const incidents = await IncidentModel.findAll({
      estado: estado ? String(estado).trim() : null,
      solo_pendientes: soloPendientesFlag,
      usuario_id: filterUserId
    });

    return res.status(200).json({
      total: incidents.length,
      incidents
    });
  } catch (error) {
    console.error('Error al consultar incidencias:', error);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno al consultar incidencias.'
    });
  }
};

/**
 * T-003 / T-005: Detalle de incidencia por ID manteniendo inmutabilidad de datos
 * GET /api/incidents/:id
 */
export const getIncidentById = async (req, res) => {
  try {
    const { id } = req.params;
    const incident = await IncidentModel.findById(id);

    if (!incident) {
      return res.status(404).json({
        code: 'INCIDENT_NOT_FOUND',
        error: `No se encontró ninguna incidencia con ID ${id}.`
      });
    }

    const isAdmin = String(req.user?.rol || '').toLowerCase() === 'administrador';
    
    // T-005: Verificación de propietario
    if (!isAdmin && incident.usuario_id && incident.usuario_id !== req.user?.id) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        error: 'No tienes autorización para consultar esta incidencia.'
      });
    }

    return res.status(200).json({ incident });
  } catch (error) {
    console.error('Error al obtener detalle de incidencia:', error);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error al consultar la incidencia.'
    });
  }
};

/**
 * T-003: Reasignar prioridad de la incidencia (solo admin)
 * PATCH /api/incidents/:id/priority
 */
export const updateIncidentPriority = async (req, res) => {
  try {
    const { id } = req.params;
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
        error: `Incidencia con ID ${id} no encontrada.`
      });
    }

    const updated = await IncidentModel.updatePriority(id, cleanData.prioridad);

    return res.status(200).json({
      message: 'Prioridad de la incidencia reasignada exitosamente.',
      incident: updated
    });
  } catch (error) {
    console.error('Error al actualizar prioridad:', error);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error al actualizar la prioridad de la incidencia.'
    });
  }
};

/**
 * T-004: Gestión de estados de la incidencia con validación de transiciones (solo admin)
 * PATCH /api/incidents/:id/status
 */
export const updateIncidentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const nuevoEstado = String(req.body.estado || '').trim();

    const existing = await IncidentModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        code: 'INCIDENT_NOT_FOUND',
        error: `Incidencia con ID ${id} no encontrada.`
      });
    }

    // T-004: Validar transición de estado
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
    console.error('Error al actualizar estado:', error);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error al actualizar el estado de la incidencia.'
    });
  }
};

export default {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncidentPriority,
  updateIncidentStatus
};
