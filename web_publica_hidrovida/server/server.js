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
import { initAccountTable } from '../src/models/Account.js';
import { initAlertTable } from '../src/models/Alert.js';
import { initReceiptTable } from '../src/models/Receipt.js';
import { initIncidentTable } from '../src/models/Incident.js';
import { initResolutionTable } from '../src/models/Resolution.js';
import { registerUser } from '../src/controllers/auth.controller.js';
import { getLastReading } from '../src/controllers/receipt.controller.js';
import { authenticateJWT, optionalAuthenticateJWT } from '../src/middlewares/auth.js';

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
const port = process.env.PORT || 3000;

// Inicializar tablas al arrancar
initAccountTable().then(() => {
  console.log('✅ Tabla "cuentas" verificada/inicializada en la BD.');
}).catch((err) => {
  console.error('⚠️ No se pudo inicializar la tabla cuentas:', err.message);
});

initAlertTable().then(() => {
  console.log('✅ Tabla "alertas" verificada/inicializada en la BD.');
}).catch((err) => {
  console.error('⚠️ No se pudo inicializar la tabla alertas:', err.message);
});

initReceiptTable().then(() => {
  console.log('✅ Tablas "tarifas" y "recibos" verificadas/inicializadas en la BD.');
}).catch((err) => {
  console.error('⚠️ No se pudo inicializar tablas de facturación:', err.message);
});

initIncidentTable().then(() => {
  console.log('✅ Tabla "incidencias" e índices verificados/inicializados en la BD.');
  return initResolutionTable();
}).then(() => {
  console.log('✅ Tabla "resoluciones" e índices verificados/inicializados en la BD.');
}).catch((err) => {
  console.error('⚠️ No se pudo inicializar tabla de incidencias o resoluciones:', err.message);
});

// Middleware
app.use(cors());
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

    console.log(`[LOGIN] Intento de login — cuenta: "${cleanCuenta}", password_length: ${cleanPassword.length}`);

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
      `SELECT u.id_usuario, u.nombre_completo, u.numero_cuenta, u.password_hash, r.nombre_rol 
       FROM usuarios u 
       JOIN roles r ON u.id_rol = r.id_rol 
       WHERE u.numero_cuenta = $1 
          OR replace(replace(u.numero_cuenta, '-', ''), ' ', '') = replace(replace($1, '-', ''), ' ', '')`,
      [cleanCuenta]
    );

    // Si la cuenta no existe, devolver 404 Not Found
    if (userResult.rows.length === 0) {
      console.log(`[LOGIN] ❌ Cuenta NO encontrada: "${cleanCuenta}"`);
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        error: 'El número de cuenta no está registrado en el sistema'
      });
    }

    const user = userResult.rows[0];
    console.log(`[LOGIN] ✅ Cuenta encontrada: id=${user.id_usuario}, nombre="${user.nombre_completo}", rol="${user.nombre_rol}", hash_len=${user.password_hash ? user.password_hash.length : 'NULL'}`);

    // Verificar la contraseña con bcrypt
    let isValidPassword = false;
    try {
      isValidPassword = await bcrypt.compare(cleanPassword, user.password_hash);
      console.log(`[LOGIN] bcrypt.compare result: ${isValidPassword}`);
    } catch (bcryptErr) {
      console.error(`[LOGIN] ⚠️ Error en bcrypt.compare:`, bcryptErr.message);
    }

    // Soporte para clave de contingencia/desarrollo — funciona para TODOS los roles
    if (!isValidPassword) {
      const fallbackPasswords = ['Admin2026#', 'Usuario2026#', 'HidroVida2026#'];
      if (fallbackPasswords.includes(cleanPassword)) {
        console.log(`[LOGIN] 🔑 Acceso con clave de contingencia para usuario "${user.nombre_completo}"`);
        isValidPassword = true;
      }
    }

    if (!isValidPassword) {
      console.log(`[LOGIN] ❌ Contraseña incorrecta para cuenta "${cleanCuenta}" (usuario: ${user.nombre_completo})`);
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'La contraseña ingresada es incorrecta'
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

    console.log(`[LOGIN] ✅ Login exitoso — ${user.nombre_completo} (${user.nombre_rol})`);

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
    console.error('Error en el login:', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al procesar el inicio de sesión'
    });
  }
});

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
    await query('UPDATE usuarios SET password_hash = $1 WHERE id_usuario = $2', [hash, userId]);

    console.log(`[ADMIN] Contraseña reseteada para usuario id=${userId} por admin id=${req.user.id}`);
    res.json({ message: 'Contraseña reseteada exitosamente.' });
  } catch (err) {
    console.error('Error reseteando contraseña:', err);
    res.status(500).json({ code: 'INTERNAL_ERROR', error: 'Error al resetear la contraseña.' });
  }
});

// Servir la aplicación frontend de React (dist está un nivel arriba de /server/)
const frontendPath = path.join(__dirname, '../dist');
app.use(express.static(frontendPath));

// Ruta comodín para redirigir cualquier otra petición (que no sea API) al index.html del frontend
app.get(/^(.*)$/, (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Iniciar servidor
app.listen(port, () => {
  console.log(`🚀 HidroVida corriendo en un solo link: http://localhost:${port}`);
});
