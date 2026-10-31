import express from 'express';
import {
  generateReceipt,
  getMyReceipts,
  getAllReceipts,
  getTarifas,
  getBillableUsers,
  payReceipt
} from '../controllers/receipt.controller.js';
import { authenticateJWT, optionalAuthenticateJWT } from '../middlewares/auth.js';
import { validateReceipt } from '../validators/receipt.validator.js';

const router = express.Router();

// GET /api/receipts/me — Recibos del usuario autenticado
router.get('/me', authenticateJWT, getMyReceipts);

// PATCH /api/receipts/:id/pay — Pagar recibo
router.patch('/:id/pay', authenticateJWT, payReceipt);

// GET /api/receipts/tarifas — Listado de tarifas
router.get('/tarifas', optionalAuthenticateJWT, getTarifas);

// GET /api/receipts/users — Listado de usuarios para facturación (solo rol Usuario, excluye administradores)
router.get('/users', optionalAuthenticateJWT, getBillableUsers);

// GET /api/receipts — Todos los recibos
router.get('/', optionalAuthenticateJWT, getAllReceipts);

// POST /api/receipts — Generar recibo de consumo
router.post(
  '/',
  optionalAuthenticateJWT,
  validateReceipt,
  generateReceipt
);

export default router;

