import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { query } from './db.js';
import dotenv from 'dotenv';

dotenv.config();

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
    const { nombreCompleto, numeroCuenta, password, sectorZona } = req.body;

    // Validación básica
    if (!nombreCompleto || !numeroCuenta || !password || !sectorZona) {
      return res.status(400).json({ error: 'Todos los campos son obligatorios' });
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

// Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor Backend corriendo en http://localhost:${port}`);
});
