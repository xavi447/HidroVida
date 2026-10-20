import { INCIDENT_PRIORITIES, INCIDENT_STATUSES, ALLOWED_STATUS_TRANSITIONS } from '../models/Incident.js';

/**
 * Valida el cuerpo de la petición para crear una incidencia (POST /api/incidents)
 */
export const validateCreateIncidentInput = (data) => {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      errors: ['El cuerpo de la petición es obligatorio y debe ser un objeto JSON.'],
      cleanData: null
    };
  }

  const { tipo, descripcion, zona_afectada } = data;

  // 1. Tipo de incidencia
  if (!tipo || typeof tipo !== 'string' || tipo.trim().length < 3) {
    errors.push('El campo "tipo" es obligatorio y debe tener al menos 3 caracteres.');
  }

  // 2. Descripción
  if (!descripcion || typeof descripcion !== 'string' || descripcion.trim().length < 5) {
    errors.push('El campo "descripcion" es obligatorio y debe tener al menos 5 caracteres.');
  }

  // 3. Zona afectada
  if (!zona_afectada || typeof zona_afectada !== 'string' || zona_afectada.trim().length < 3) {
    errors.push('El campo "zona_afectada" es obligatorio y debe tener al menos 3 caracteres.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    cleanData: errors.length === 0 ? {
      tipo: tipo.trim(),
      descripcion: descripcion.trim(),
      zona_afectada: zona_afectada.trim()
    } : null
  };
};

/**
 * Valida el cuerpo de la petición para reasignar la prioridad (PATCH /api/incidents/:id/priority)
 */
export const validatePriorityUpdateInput = (data) => {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      errors: ['El cuerpo de la petición es obligatorio.'],
      cleanData: null
    };
  }

  const validPriorities = Object.values(INCIDENT_PRIORITIES);
  const prioridad = String(data.prioridad || '').trim();

  if (!prioridad || !validPriorities.includes(prioridad)) {
    errors.push(`El campo "prioridad" es obligatorio y debe ser uno de los niveles válidos: ${validPriorities.join(', ')}.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    cleanData: errors.length === 0 ? { prioridad } : null
  };
};

/**
 * Valida la transición de estado (PATCH /api/incidents/:id/status)
 * Transiciones permitidas: Nueva → Pendiente → En proceso → Atendida → Cerrada
 */
export const validateStatusTransition = (estadoActual, nuevoEstado) => {
  const validStatuses = Object.values(INCIDENT_STATUSES);

  if (!nuevoEstado || !validStatuses.includes(nuevoEstado)) {
    return {
      isValid: false,
      error: `El estado "${nuevoEstado}" no es válido. Estados permitidos: ${validStatuses.join(', ')}.`
    };
  }

  if (estadoActual === nuevoEstado) {
    return {
      isValid: false,
      error: `La incidencia ya se encuentra en estado "${estadoActual}".`
    };
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[estadoActual] || [];

  if (!allowedNext.includes(nuevoEstado)) {
    return {
      isValid: false,
      error: `Transición de estado no permitida: "${estadoActual}" no puede pasar directamente a "${nuevoEstado}". Flujo requerido: Nueva → Pendiente → En proceso → Atendida → Cerrada.`
    };
  }

  return {
    isValid: true,
    error: null
  };
};

/**
 * HU-006 (T-002): Valida los datos para resolver una incidencia (PATCH /api/incidents/:id/resolve)
 */
export const validateResolveIncidentInput = (data) => {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      errors: ['El cuerpo de la petición es obligatorio y debe ser un objeto JSON.'],
      cleanData: null
    };
  }

  const rawSolucion = data.solucion ?? data.descripcion_solucion ?? data.descripcion;

  if (rawSolucion === undefined || rawSolucion === null || typeof rawSolucion !== 'string' || rawSolucion.trim().length === 0) {
    errors.push('La descripción de la "solucion" es obligatoria.');
  } else if (rawSolucion.trim().length < 5) {
    errors.push('La "solucion" debe contener al menos 5 caracteres explicando la intervención realizada.');
  } else if (rawSolucion.trim().length > 2000) {
    errors.push('La "solucion" no puede superar la longitud máxima permitida de 2000 caracteres.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    cleanData: errors.length === 0 ? { solucion: rawSolucion.trim() } : null
  };
};

/**
 * HU-006 (T-002): Valida que el estado actual permita resolver la incidencia
 * Rechaza con 409 si ya está Resuelta o Cerrada.
 */
export const canResolveIncident = (estadoActual) => {
  if (estadoActual === INCIDENT_STATUSES.RESUELTA || estadoActual === 'Resuelta') {
    return {
      canResolve: false,
      code: 'INCIDENT_ALREADY_RESOLVED',
      error: 'La incidencia ya se encuentra en estado "Resuelta" y no puede resolverse nuevamente.'
    };
  }

  if (estadoActual === INCIDENT_STATUSES.CERRADA || estadoActual === 'Cerrada') {
    return {
      canResolve: false,
      code: 'INCIDENT_ALREADY_CLOSED',
      error: 'La incidencia ya se encuentra en estado terminal "Cerrada" y no puede ser resuelta.'
    };
  }

  return {
    canResolve: true,
    code: null,
    error: null
  };
};

export default {
  validateCreateIncidentInput,
  validatePriorityUpdateInput,
  validateStatusTransition,
  validateResolveIncidentInput,
  canResolveIncident
};
