/**
 * Rutas de recibos (receipt.routes.js)
 * Aplica autenticación JWT y control de roles según cada endpoint.
 */
import express from 'express';
import {
  generateReceipt,
  getMyReceipts,
  getAllReceipts,
  getTarifas,
  getBillableUsers
} from '../controllers/receipt.controller.js';
import { authenticateJWT, requireRole } from '../middlewares/auth.js';
import { validateReceipt } from '../validators/receipt.validator.js';

const router = express.Router();

// GET /api/receipts/me — Recibos del usuario autenticado
router.get('/me', authenticateJWT, getMyReceipts);

// GET /api/receipts/tarifas — Listado de tarifas (solo admin)
router.get('/tarifas', authenticateJWT, requireRole('admin'), getTarifas);

// GET /api/receipts/users — Listado de usuarios para facturación (solo rol Usuario, excluye administradores)
router.get('/users', authenticateJWT, requireRole('admin'), getBillableUsers);

// GET /api/receipts — Todos los recibos (solo admin)
router.get('/', authenticateJWT, requireRole('admin'), getAllReceipts);

// POST /api/receipts — Generar recibo de consumo (solo admin)
router.post(
  '/',
  authenticateJWT,
  requireRole('admin'),
  validateReceipt,
  generateReceipt
);

export default router;
