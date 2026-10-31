import express from 'express';
import {
  createAlert,
  getActiveAlerts,
  getPublicAlerts,
  getAllAlerts,
  getAlertById,
  deactivateAlert,
  deleteAlert
} from '../controllers/alert.controller.js';
import { optionalAuthenticateJWT } from '../middlewares/auth.js';
import { validateAlert } from '../validators/alert.validator.js';

const router = express.Router();
export const publicAlertRoutes = express.Router();

/**
 * ==========================================
 * RUTAS PÚBLICAS (Sin autenticación)
 * ==========================================
 */
// GET /api/public/alerts
publicAlertRoutes.get('/', getPublicAlerts);

/**
 * ==========================================
 * RUTAS /api/alerts
 * ==========================================
 */

// Consulta de alertas activas para pantalla de usuario y vistas
// GET /api/alerts/active
router.get('/active', optionalAuthenticateJWT, getActiveAlerts);

// Ruta pública alternativa montada directamente en /api/alerts/public
router.get('/public', getPublicAlerts);

// Listado de todas las alertas para panel de administración
// GET /api/alerts
router.get('/', optionalAuthenticateJWT, getAllAlerts);

// Consulta de alerta individual por ID
// GET /api/alerts/:id
router.get('/:id', optionalAuthenticateJWT, getAlertById);

// Publicación de alertas con validaciones normalizadas
// POST /api/alerts
router.post(
  '/',
  optionalAuthenticateJWT,
  validateAlert,
  createAlert
);

// Desactivación de alerta (soft delete)
// PATCH /api/alerts/:id/deactivate
router.patch(
  '/:id/deactivate',
  optionalAuthenticateJWT,
  deactivateAlert
);

// Eliminación de alerta
// DELETE /api/alerts/:id
router.delete(
  '/:id',
  optionalAuthenticateJWT,
  deleteAlert
);

export default router;
