/**
 * T-004 / T-005 / T-006: Rutas de recibos (receipt.routes.js)
 * Aplica JWT y requireRole según cada endpoint.
 */
import express from 'express';
import {
  generateReceipt,
  getMyReceipts,
  getAllReceipts,
  getTarifas
} from '../controllers/receipt.controller.js';
import { authenticateJWT, requireRole } from '../middlewares/auth.js';
import { validateReceipt } from '../validators/receipt.validator.js';

const router = express.Router();

/**
 * ─────────────────────────────────────────────
 * T-006: Seguridad aplicada en cada ruta
 * ─────────────────────────────────────────────
 */

// T-005: GET /api/receipts/me — Recibos del usuario autenticado (propiedad validada en controller)
router.get('/me', authenticateJWT, getMyReceipts);

// T-005: GET /api/receipts/tarifas — Listado de tarifas (solo admin)
router.get('/tarifas', authenticateJWT, requireRole('admin'), getTarifas);

// T-005: GET /api/receipts — Todos los recibos (solo admin)
router.get('/', authenticateJWT, requireRole('admin'), getAllReceipts);

// T-004: POST /api/receipts — Generar recibo (solo admin)
//        validateReceipt también verifica la existencia de la cuenta (T-002)
router.post(
  '/',
  authenticateJWT,
  requireRole('admin'),
  validateReceipt,
  generateReceipt
);

export default router;
