import { AlertModel, formatAlertDTO } from '../models/Alert.js';
import { validateAlertInput } from '../validators/alert.validator.js';

// Cache en memoria compartida para consultas de alto rendimiento con invalidación atómica
let alertsCache = {
  active: null,
  public: null,
  lastUpdated: 0
};

const invalidateAlertsCache = () => {
  alertsCache.active = null;
  alertsCache.public = null;
  alertsCache.lastUpdated = Date.now();
};

/**
 * Endpoint de publicación de alertas
 * POST /api/alerts
 * Requiere autenticación y rol de administrador.
 */
export const createAlert = async (req, res) => {
  try {
    // Si la petición no pasó por el middleware de validación, validar aquí
    const { isValid, errors, cleanData } = validateAlertInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        error: 'Error de validación en los datos de la alerta.',
        details: errors
      });
    }

    // El usuario autenticado es registrado como creador (FK a usuarios)
    const creado_por = req.user?.id || req.user?.id_usuario || null;

    const newAlert = await AlertModel.create({
      tipo_alerta: cleanData.tipo_alerta,
      zona_afectada: cleanData.zona_afectada,
      titulo: cleanData.titulo,
      fecha_evento: cleanData.fecha_evento,
      hora_inicio: cleanData.hora_inicio,
      motivo: cleanData.motivo,
      descripcion: cleanData.descripcion,
      estado: cleanData.estado || 'activa',
      visible_publico: cleanData.visible_publico !== undefined ? cleanData.visible_publico : true,
      creado_por
    });

    // Invalidar caché para garantizar que todas las pantallas reflejen el cambio de inmediato
    invalidateAlertsCache();

    const formatted = formatAlertDTO(newAlert, false);

    return res.status(201).json({
      message: 'Alerta publicada exitosamente.',
      alert: formatted
    });

  } catch (error) {
    console.error('Error al publicar alerta:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al procesar la publicación de la alerta.'
    });
  }
};

/**
 * Endpoint de consulta para pantalla de usuario autenticado
 * GET /api/alerts/active
 * Filtra por estado 'activa', ordena por nivel/fecha y devuelve tipo, título, zona, fecha, hora y motivo.
 * Si no existen alertas vigentes, devuelve una lista vacía [].
 */
export const getActiveAlerts = async (req, res) => {
  try {
    if (alertsCache.active) {
      return res.status(200).json(alertsCache.active);
    }

    const rows = await AlertModel.findActive();

    // Si no existen alertas vigentes, devolver lista vacía []
    if (!rows || rows.length === 0) {
      alertsCache.active = [];
      return res.status(200).json([]);
    }

    const activeList = rows.map((r) => formatAlertDTO(r, false));
    alertsCache.active = activeList;

    return res.status(200).json(activeList);

  } catch (error) {
    console.error('Error al consultar alertas activas:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al consultar alertas activas.'
    });
  }
};

/**
 * Endpoint de consulta para pantalla pública (sin autenticación)
 * GET /api/public/alerts
 * Filtra por visible_publico = true y estado 'activa', usando un DTO reducido sin campos administrativos.
 */
export const getPublicAlerts = async (req, res) => {
  try {
    if (alertsCache.public) {
      return res.status(200).json(alertsCache.public);
    }

    const rows = await AlertModel.findPublic();

    if (!rows || rows.length === 0) {
      alertsCache.public = [];
      return res.status(200).json([]);
    }

    // DTO reducido que excluye creado_por y campos administrativos
    const publicList = rows.map((r) => formatAlertDTO(r, true));
    alertsCache.public = publicList;

    return res.status(200).json(publicList);

  } catch (error) {
    console.error('Error al consultar alertas públicas:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al consultar alertas públicas.'
    });
  }
};

/**
 * Consulta de todas las alertas (panel de administración)
 * GET /api/alerts
 */
export const getAllAlerts = async (req, res) => {
  try {
    const rows = await AlertModel.findAll();
    const list = rows.map((r) => formatAlertDTO(r, false));
    return res.status(200).json(list);
  } catch (error) {
    console.error('Error al consultar todas las alertas:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al consultar el listado de alertas.'
    });
  }
};

/**
 * Consulta de alerta individual por ID
 * GET /api/alerts/:id
 */
export const getAlertById = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID de la alerta debe ser un número entero positivo.'
      });
    }
    const alert = await AlertModel.findById(id);

    if (!alert) {
      return res.status(404).json({
        code: 'ALERT_NOT_FOUND',
        error: 'No se encontró ninguna alerta con el ID proporcionado.'
      });
    }

    return res.status(200).json(formatAlertDTO(alert, false));
  } catch (error) {
    console.error('Error al consultar alerta por ID:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor.'
    });
  }
};

/**
 * Desactivación de alertas (Soft delete)
 * PATCH /api/alerts/:id/deactivate
 * Cambia el estado a 'inactiva' y garantiza que no aparezca en consultas activas ni públicas.
 */
export const deactivateAlert = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID de la alerta debe ser un número entero positivo.'
      });
    }

    const existing = await AlertModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        code: 'ALERT_NOT_FOUND',
        error: 'No se encontró la alerta para desactivar.'
      });
    }

    const updated = await AlertModel.deactivate(id);

    // Invalidar caché inmediatamente para reflejar la baja en consultas de usuario y pública
    invalidateAlertsCache();

    return res.status(200).json({
      message: 'Alerta desactivada exitosamente (soft delete aplicado).',
      alert: formatAlertDTO(updated, false)
    });

  } catch (error) {
    console.error('Error al desactivar alerta:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al procesar la desactivación.'
    });
  }
};

/**
 * Eliminación de alerta (física)
 * DELETE /api/alerts/:id
 */
export const deleteAlert = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id) || id <= 0) {
      return res.status(400).json({
        code: 'INVALID_ID',
        error: 'El ID de la alerta debe ser un número entero positivo.'
      });
    }

    const existing = await AlertModel.findById(id);
    if (!existing) {
      return res.status(404).json({
        code: 'ALERT_NOT_FOUND',
        error: 'No se encontró la alerta para eliminar.'
      });
    }

    const deleted = await AlertModel.delete(id);

    // Invalidar caché
    invalidateAlertsCache();

    return res.status(200).json({
      message: 'Alerta eliminada exitosamente del sistema.',
      alert: formatAlertDTO(deleted, false)
    });

  } catch (error) {
    console.error('Error al eliminar alerta:', error.message);
    return res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al procesar la eliminación.'
    });
  }
};

export default {
  createAlert,
  getActiveAlerts,
  getPublicAlerts,
  getAllAlerts,
  getAlertById,
  deactivateAlert,
  deleteAlert
};
