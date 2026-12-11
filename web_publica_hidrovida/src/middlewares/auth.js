import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_temporal_hidrovida';

/**
 * Middleware para autenticación mediante token JWT
 * Valida la existencia y validez del token en los headers de la petición.
 * Responde 401 si no hay token o si ha expirado/es inválido.
 */
export const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  let token = null;

  if (authHeader && typeof authHeader === 'string') {
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else {
      token = authHeader.trim();
    }
  } else if (req.headers['x-access-token']) {
    token = String(req.headers['x-access-token']).trim();
  }

  // 401 si no hay sesión / token
  if (!token) {
    return res.status(401).json({
      code: 'UNAUTHORIZED',
      error: 'Acceso no autorizado. Se requiere iniciar sesión y proporcionar un token JWT.'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      code: 'INVALID_TOKEN',
      error: 'Token de acceso inválido o expirado. Por favor inicia sesión nuevamente.'
    });
  }
};

/**
 * Middleware de autenticación JWT opcional
 * Si viene token válido, inyecta req.user. Si no, permite continuar con req.user = null.
 */
export const optionalAuthenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  let token = null;

  if (authHeader && typeof authHeader === 'string') {
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else {
      token = authHeader.trim();
    }
  } else if (req.headers['x-access-token']) {
    token = String(req.headers['x-access-token']).trim();
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    req.user = null;
    next();
  }
};


/**
 * Middleware para autorización y control de acceso basado en roles
 * Responde 401 si no hay usuario en sesión y 403 si no tiene permisos suficientes.
 * 
 * @param {string|string[]} requiredRole - Rol o roles requeridos (ej. 'admin', 'Administrador')
 */
export const requireRole = (requiredRole) => {
  const targetRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  const normalizedTargets = targetRoles.map((r) => String(r).toLowerCase());

  return (req, res, next) => {
    // 401 si no hay sesión
    if (!req.user) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        error: 'Acceso no autorizado. Se requiere una sesión activa.'
      });
    }

    const userRole = String(
      req.user.rol || req.user.role || req.user.nombre_rol || ''
    ).toLowerCase();

    // Mapeo flexible: 'admin' coincide con 'administrador' y viceversa
    const isAdminTarget = normalizedTargets.includes('admin') || normalizedTargets.includes('administrador');
    const userIsAdmin = userRole === 'admin' || userRole === 'administrador';

    const hasPermission =
      (isAdminTarget && userIsAdmin) ||
      normalizedTargets.includes(userRole);

    // 403 si el usuario no tiene permisos administrativos
    if (!hasPermission) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        error: 'Acceso denegado. Se requieren permisos administrativos para realizar esta acción.'
      });
    }

    next();
  };
};

// Aliases convenientes
export const verifyToken = authenticateJWT;
export const authMiddleware = authenticateJWT;
export const requireAdmin = requireRole('admin');

export default {
  authenticateJWT,
  verifyToken,
  authMiddleware,
  requireRole,
  requireAdmin
};
