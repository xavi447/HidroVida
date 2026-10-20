import express from 'express';
import {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncidentPriority,
  updateIncidentStatus,
  resolveIncident
} from '../controllers/incident.controller.js';
import { authenticateJWT, requireRole } from '../middlewares/auth.js';

const router = express.Router();

/**
 * ─────────────────────────────────────────────────────────────
 * Rutas de Incidencias (HU-003: Recepción y priorización, HU-006: Resolución)
 * T-001 / T-002 / T-003 / T-004 / T-005
 * ─────────────────────────────────────────────────────────────
 */

// T-001: POST /api/incidents — Reportar una nueva incidencia (Cualquier usuario autenticado)
router.post('/', authenticateJWT, createIncident);

// T-003 / T-004 / T-005: GET /api/incidents — Consultar incidencias ordenadas por prioridad
// (Admin ve todas, Usuario regular solo ve las propias; soporte de ?estado y ?solo_pendientes)
router.get('/', authenticateJWT, getIncidents);

// T-003 / T-005: GET /api/incidents/:id — Detalle inmutable de una incidencia
router.get('/:id', authenticateJWT, getIncidentById);

// T-003 / T-005: PATCH /api/incidents/:id/priority — Reasignar prioridad (Solo Admin)
router.patch('/:id/priority', authenticateJWT, requireRole('admin'), updateIncidentPriority);

// T-004 / T-005: PATCH /api/incidents/:id/status — Actualizar estado con validación de flujo (Solo Admin)
router.patch('/:id/status', authenticateJWT, requireRole('admin'), updateIncidentStatus);

// HU-006 (T-002 / T-005): PATCH /api/incidents/:id/resolve — Resolver incidencia transaccionalmente (Solo Admin)
router.patch('/:id/resolve', authenticateJWT, requireRole('admin'), resolveIncident);

export default router;
