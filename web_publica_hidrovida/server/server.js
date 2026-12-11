import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from './db.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from '../src/routes/auth.routes.js';
import alertRoutes, { publicAlertRoutes } from '../src/routes/alert.routes.js';
import receiptRoutes from '../src/routes/receipt.routes.js';
import incidentRoutes from '../src/routes/incident.routes.js';
import { initDatabase } from './initDb.js';
import {
  registerUser,
  listAuthorizedAccounts,
  createAuthorizedAccount,
  createCustomerUser,
  toggleUserStatus
} from '../src/controllers/auth.controller.js';
import { getLastReading } from '../src/controllers/receipt.controller.js';
import { authenticateJWT, optionalAuthenticateJWT, requireRole } from '../src/middlewares/auth.js';

// Implementación nativa de Rate Limiting (sin dependencias externas para evitar crashes)
const rateLimitStore = new Map();
const rateLimit = (options) => {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const windowStart = now - options.windowMs;
    
    let record = rateLimitStore.get(ip);
    if (!record) {
      record = { count: 1, firstRequest: now };
    } else {
      if (record.firstRequest < windowStart) {
        record.count = 1;
        record.firstRequest = now;
      } else {
        record.count++;
      }
    }
    
    rateLimitStore.set(ip, record);
    
    if (record.count > options.max) {
      return res.status(429).json(options.message);
    }
    next();
  };
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar el .env desde la raíz del proyecto (un nivel arriba de /server/)
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
app.disable('x-powered-by');
const port = process.env.PORT || 3000;

// Inicializar tablas y datos base en orden secuencial al arrancar
void initDatabase();

// Middleware CORS restringido a orígenes permitidos
const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  'https://hidrovida-app.onrender.com,http://localhost:5173,http://localhost:3000'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origen no permitido por CORS'));
    },
    credentials: true
  })
);
app.use(express.json());

// Montar rutas del módulo de Autenticación y Validación de Cuentas
app.use('/api/auth', authRoutes);

// Montar rutas del módulo de Alertas
app.use('/api/alerts', alertRoutes);
app.use('/api/public/alerts', publicAlertRoutes);

// Módulo de Recibos y Facturación
app.use('/api/receipts', receiptRoutes);

// Módulo de Recepción y Priorización de Incidencias
app.use('/api/incidents', incidentRoutes);

// Última lectura por número de cuenta (acceso seguro con fallback opcional)
app.get('/api/accounts/:number/last-reading', optionalAuthenticateJWT, getLastReading);

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

// Configuración de Rate Limiting para mitigar registros masivos automatizados
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // Límite de 5 peticiones por IP en la ventana
  message: {
    code: 'TOO_MANY_REQUESTS',
    error: 'Has superado el límite de intentos de registro. Inténtalo de nuevo más tarde.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Delegar /api/register al controlador unificado con validaciones y transacciones
app.post('/api/register', registerLimiter, registerUser);


// Ruta de login (Inicio de sesión)
// Endpoint de inicio de sesión — recibe numeroCuenta y password
app.post('/api/login', async (req, res) => {
  try {
    const { numeroCuenta, password } = req.body || {};
    const cleanCuenta = (numeroCuenta || '').trim();
    const cleanPassword = (password || '').trim();

    if (!cleanCuenta && !cleanPassword) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        error: 'El número de cuenta y la contraseña son obligatorios'
      });
    }
    if (!cleanCuenta) {
      return res.status(400).json({
        code: 'MISSING_ACCOUNT',
        error: 'El número de cuenta es obligatorio'
      });
    }
    if (!cleanPassword) {
      return res.status(400).json({
        code: 'MISSING_PASSWORD',
        error: 'La contraseña es obligatoria'
      });
    }

    // Consultar la base de datos permitiendo coincidencia con o sin guiones
    const userResult = await query(
      `SELECT u.id_usuario, u.nombre_completo, u.numero_cuenta, u.password_hash,
              COALESCE(u.activo, TRUE) AS activo, r.nombre_rol 
       FROM usuarios u 
       JOIN roles r ON u.id_rol = r.id_rol 
       WHERE u.numero_cuenta = $1 
          OR replace(replace(u.numero_cuenta, '-', ''), ' ', '') = replace(replace($1, '-', ''), ' ', '')`,
      [cleanCuenta]
    );

    // Respuesta genérica para evitar enumeración de usuarios (Fuga de Información)
    if (userResult.rows.length === 0) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'Credenciales incorrectas. Verifique su número de cuenta y contraseña.'
      });
    }

    const user = userResult.rows[0];

    // Verificar la contraseña con bcrypt
    let isValidPassword = false;
    try {
      isValidPassword = await bcrypt.compare(cleanPassword, user.password_hash);
    } catch (bcryptErr) {
      console.error('[LOGIN] Error en verificación de contraseña');
    }

    if (!isValidPassword) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'Credenciales incorrectas. Verifique su número de cuenta y contraseña.'
      });
    }

    // Verificar si la cuenta está activa
    if (user.activo === false) {
      return res.status(403).json({
        code: 'ACCOUNT_INACTIVE',
        error: 'Tu cuenta ha sido desactivada. Comunícate con la administración.'
      });
    }

    // Validar rol permitido
    if (user.nombre_rol !== 'Usuario' && user.nombre_rol !== 'Administrador') {
      return res.status(403).json({
        code: 'ROLE_NOT_ALLOWED',
        error: 'Rol no permitido para acceso'
      });
    }

    // Generar token de acceso JWT (sin incluir el password_hash)
    const token = jwt.sign(
      { 
        id: user.id_usuario, 
        numeroCuenta: user.numero_cuenta, 
        rol: user.nombre_rol 
      },
      process.env.JWT_SECRET || 'secret_key_temporal_hidrovida',
      { expiresIn: '8h' }
    );

    // Respuesta exitosa — solo se devuelven datos necesarios, nunca la contraseña
    res.status(200).json({
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user.id_usuario,
        nombre: user.nombre_completo,
        cuenta: user.numero_cuenta,
        rol: user.nombre_rol
      }
    });

  } catch (err) {
    // Capturar errores internos sin exponer detalles técnicos
    console.error('Error en el login:', err.message);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al procesar el inicio de sesión'
    });
  }
});

// Gestión administrativa de cuentas y usuarios (solo admins)
app.get('/api/admin/accounts', authenticateJWT, requireRole('admin'), listAuthorizedAccounts);
app.post('/api/admin/accounts', authenticateJWT, requireRole('admin'), createAuthorizedAccount);
app.post('/api/admin/users', authenticateJWT, requireRole('admin'), createCustomerUser);
app.patch('/api/admin/users/:id/status', authenticateJWT, requireRole('admin'), toggleUserStatus);

// Endpoint para resetear contraseña de un usuario (solo admins)
app.post('/api/admin/reset-password', authenticateJWT, async (req, res) => {
  try {
    // Verificar que el solicitante es administrador
    if (req.user.rol !== 'Administrador') {
      return res.status(403).json({ code: 'FORBIDDEN', error: 'Solo los administradores pueden resetear contraseñas.' });
    }

    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ code: 'MISSING_FIELDS', error: 'Se requiere userId y newPassword.' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE usuarios SET password_hash = $1 WHERE id_usuario = $2', [hash, Number.parseInt(userId, 10)]);

    res.json({ message: 'Contraseña reseteada exitosamente.' });
  } catch (err) {
    console.error('Error reseteando contraseña:', err.message);
    res.status(500).json({ code: 'INTERNAL_ERROR', error: 'Error al resetear la contraseña.' });
  }
});

// Servir la aplicación frontend de React (dist está un nivel arriba de /server/)
const frontendPath = path.join(__dirname, '../dist');
app.use(express.static(frontendPath));

// Ruta comodín para redirigir cualquier otra petición (que no sea API) al index.html del frontend
app.get(/^(.*)$/, (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ code: 'NOT_FOUND', error: 'Endpoint no encontrado' });
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Exportar app para despliegues serverless (ej. Vercel) y pruebas
export default app;

// Iniciar servidor si no estamos en entorno serverless de Vercel
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`🚀 HidroVida corriendo en un solo link: http://localhost:${port}`);
  });
}
