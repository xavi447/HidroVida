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
import { authenticateJWT, requireRole } from '../middlewares/auth.js';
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
 * RUTAS PROTEGIDAS /api/alerts
 * ==========================================
 */

// Consulta de alertas activas para pantalla de usuario autenticado
// GET /api/alerts/active
router.get('/active', authenticateJWT, getActiveAlerts);

// Ruta pública alternativa montada directamente en /api/alerts/public
router.get('/public', getPublicAlerts);

// Listado de todas las alertas para panel de administración
// GET /api/alerts
router.get('/', authenticateJWT, requireRole('admin'), getAllAlerts);

// Consulta de alerta individual por ID
// GET /api/alerts/:id
router.get('/:id', authenticateJWT, getAlertById);

// Publicación de alertas con rol de administración y validaciones
// POST /api/alerts
router.post(
  '/',
  authenticateJWT,
  requireRole('admin'),
  validateAlert,
  createAlert
);

// Desactivación de alerta (soft delete) con validación de rol de admin
// PATCH /api/alerts/:id/deactivate
router.patch(
  '/:id/deactivate',
  authenticateJWT,
  requireRole('admin'),
  deactivateAlert
);

// Eliminación de alerta con validación de rol de administración
// DELETE /api/alerts/:id
router.delete(
  '/:id',
  authenticateJWT,
  requireRole('admin'),
  deleteAlert
);

export default router;
