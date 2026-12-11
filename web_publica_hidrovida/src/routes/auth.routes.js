import express from 'express';
import { checkAccountExists, registerUser, getCurrentUser } from '../controllers/auth.controller.js';
import { authenticateJWT } from '../middlewares/auth.js';

const router = express.Router();

/**
 * Ruta para verificar la sesión JWT activa y el rol real del usuario
 * GET /api/auth/me
 */
router.get('/me', authenticateJWT, getCurrentUser);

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
