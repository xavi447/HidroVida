import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from './db.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Cargar el .env desde la raíz del proyecto (un nivel arriba de /server/)
dotenv.config({ path: new URL('../.env', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1') });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

// Ruta de registro
app.post('/api/register', async (req, res) => {
  try {
    const { nombreCompleto, numeroCuenta, password, confirmPassword, sectorZona } = req.body;

    // Validación básica
    if (!nombreCompleto || !numeroCuenta || !password || !sectorZona) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    }

    // Validación de confirmación de contraseña
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Las contraseñas no coinciden' });
    }

    // Validación formato número de cuenta (XXXX-XXXXXX-XXX-X)
    const cuentaRegex = /^\d{4}-\d{6}-\d{3}-\d{1}$/;
    if (!cuentaRegex.test(numeroCuenta)) {
      return res.status(400).json({ error: 'El número de cuenta debe tener el formato exacto 0000-000000-000-0' });
    }

    // Validación de seguridad de contraseña
    if (password.length < 8 || 
        !/[0-9]/.test(password) || 
        !/[a-z]/.test(password) || 
        !/[A-Z]/.test(password) || 
        !/[^a-zA-Z0-9]/.test(password)) {
      return res.status(400).json({ error: 'La contraseña no cumple con los requisitos de seguridad' });
    }

    // 1. Verificar si la zona ya existe (o insertarla si decidimos hacerlo dinámicamente)
    // Para este ejemplo, buscaremos la zona por nombre, si no existe la creamos
    let zonaResult = await query('SELECT id_zona FROM zonas WHERE nombre_zona = $1', [sectorZona]);
    let id_zona;
    
    if (zonaResult.rows.length === 0) {
      // Insertar nueva zona
      const insertZona = await query(
        'INSERT INTO zonas (nombre_zona) VALUES ($1) RETURNING id_zona',
        [sectorZona]
      );
      id_zona = insertZona.rows[0].id_zona;
    } else {
      id_zona = zonaResult.rows[0].id_zona;
    }

    // 2. Obtener el id_rol para "Usuario" (por defecto)
    const rolResult = await query("SELECT id_rol FROM roles WHERE nombre_rol = 'Usuario'");
    if (rolResult.rows.length === 0) {
      return res.status(500).json({ error: 'Rol predeterminado no encontrado en la BD' });
    }
    const id_rol = rolResult.rows[0].id_rol;

    // 3. Hashear la contraseña
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4. Insertar el usuario
    const insertUser = await query(
      `INSERT INTO usuarios (nombre_completo, numero_cuenta, password_hash, id_zona, id_rol) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id_usuario, nombre_completo, numero_cuenta`,
      [nombreCompleto, numeroCuenta, passwordHash, id_zona, id_rol]
    );

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      user: insertUser.rows[0]
    });
  } catch (err) {
    console.error('Error en el registro:', err);
    // Manejar el error de unicidad del número de cuenta (código 23505 en PostgreSQL)
    if (err.code === '23505') {
      return res.status(400).json({ error: 'El número de cuenta ya está registrado' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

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
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Iniciar servidor
app.listen(port, () => {
  console.log(`🚀 HidroVida corriendo en un solo link: http://localhost:${port}`);
});
