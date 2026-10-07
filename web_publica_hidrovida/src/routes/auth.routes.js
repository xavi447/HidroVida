import express from 'express';
import { checkAccountExists, registerUser } from '../controllers/auth.controller.js';

const router = express.Router();

/**
 * Tarea 3: Ruta para validación de existencia y disponibilidad de cuenta
 * POST /api/auth/validate-account
 */
router.post('/validate-account', checkAccountExists);

/**
 * Tarea 4: Ruta para registro seguro de usuarios
 * POST /api/auth/register
 */
router.post('/register', registerUser);

export default router;
