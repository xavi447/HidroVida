import express from 'express';
import {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncidentPriority,
  updateIncidentStatus,
  resolveIncident
} from '../controllers/incident.controller.js';
import { authenticateJWT, optionalAuthenticateJWT, requireRole } from '../middlewares/auth.js';

const router = express.Router();

/**
 * ─────────────────────────────────────────────────────────────
 * Rutas de Incidencias: Recepción, Priorización y Resolución
 * ─────────────────────────────────────────────────────────────
 */

// POST /api/incidents — Reportar una nueva incidencia (Solo usuario registrado/autenticado)
router.post('/', authenticateJWT, createIncident);

// GET /api/incidents — Consultar incidencias ordenadas por prioridad
// (Admin ve todas, Usuario regular solo ve las propias; soporte de ?estado y ?solo_pendientes)
router.get('/', authenticateJWT, getIncidents);

// GET /api/incidents/:id — Detalle inmutable de una incidencia
router.get('/:id', authenticateJWT, getIncidentById);

// PATCH /api/incidents/:id/priority — Reasignar prioridad (Solo Admin)
router.patch('/:id/priority', authenticateJWT, requireRole('admin'), updateIncidentPriority);

// PATCH /api/incidents/:id/status — Actualizar estado con validación de flujo (Solo Admin)
router.patch('/:id/status', authenticateJWT, requireRole('admin'), updateIncidentStatus);

// PATCH /api/incidents/:id/resolve — Resolver incidencia transaccionalmente (Solo Admin)
router.patch('/:id/resolve', authenticateJWT, requireRole('admin'), resolveIncident);

export default router;
