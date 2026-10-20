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
import { authenticateJWT } from '../src/middlewares/auth.js';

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

// Montar rutas del módulo de Alertas (T-001 a T-005)
app.use('/api/alerts', alertRoutes);
app.use('/api/public/alerts', publicAlertRoutes);

// HU-003: Módulo de Recibos y Facturación
app.use('/api/receipts', receiptRoutes);

// HU-003: Módulo de Recepción y Priorización de Incidencias (T-001 a T-005)
app.use('/api/incidents', incidentRoutes);

// T-005: Última lectura por número de cuenta (JWT; validación de propiedad en controller)
app.get('/api/accounts/:number/last-reading', authenticateJWT, getLastReading);

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

// Configuración de Rate Limiting para mitigar registros masivos automatizados (CA)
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
// T-001: Endpoint de inicio de sesión — recibe numeroCuenta y password
app.post('/api/login', async (req, res) => {
  try {
    // T-002: Validar que ambos campos estén presentes
    const { numeroCuenta, password } = req.body;

    if (!numeroCuenta && !password) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        error: 'El número de cuenta y la contraseña son obligatorios'
      });
    }
    if (!numeroCuenta) {
      return res.status(400).json({
        code: 'MISSING_ACCOUNT',
        error: 'El número de cuenta es obligatorio'
      });
    }
    if (!password) {
      return res.status(400).json({
        code: 'MISSING_PASSWORD',
        error: 'La contraseña es obligatoria'
      });
    }

    // T-003: Consultar la base de datos con el número de cuenta
    // Solo se seleccionan los campos necesarios (sin exponer información innecesaria)
    const userResult = await query(
      `SELECT u.id_usuario, u.nombre_completo, u.numero_cuenta, u.password_hash, r.nombre_rol 
       FROM usuarios u 
       JOIN roles r ON u.id_rol = r.id_rol 
       WHERE u.numero_cuenta = $1`,
      [numeroCuenta]
    );

    // T-004: Si la cuenta no existe, devolver 404 Not Found
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        error: 'El número de cuenta no está registrado en el sistema'
      });
    }

    const user = userResult.rows[0];

    // T-005: Verificar la contraseña de forma segura con bcrypt
    // bcrypt.compare compara el texto plano contra el hash sin exponer el hash
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'La contraseña ingresada es incorrecta'
      });
    }

    // T-007: Validar rol permitido
    if (user.nombre_rol !== 'Usuario' && user.nombre_rol !== 'Administrador') {
      return res.status(403).json({
        code: 'ROLE_NOT_ALLOWED',
        error: 'Rol no permitido para acceso'
      });
    }

    // T-008: Generar token de acceso JWT (sin incluir el password_hash)
    const token = jwt.sign(
      { 
        id: user.id_usuario, 
        numeroCuenta: user.numero_cuenta, 
        rol: user.nombre_rol 
      },
      process.env.JWT_SECRET || 'secret_key_temporal_hidrovida',
      { expiresIn: '8h' }
    );

    // T-009: Respuesta exitosa — solo se devuelven datos necesarios, nunca la contraseña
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
    // T-010 y T-011: Capturar errores internos sin exponer detalles técnicos
    console.error('Error en el login:', err);
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      error: 'Error interno del servidor al procesar el inicio de sesión'
    });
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
