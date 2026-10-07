import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

// Configurar .env desde la raíz
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const { Pool } = pg;
const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
});

const admins = [
  { nombre: 'Walter Benavides', cuenta: '0000-000001-000-0' },
  { nombre: 'Javier Soriano', cuenta: '0000-000002-000-0' },
  { nombre: 'Steven Campos', cuenta: '0000-000003-000-0' },
  { nombre: 'Yomi Gavidia', cuenta: '0000-000004-000-0' },
  { nombre: 'Dany Romero', cuenta: '0000-000005-000-0' },
  { nombre: 'Admin Prueba', cuenta: '0000-000006-000-0' },

];

const passwordPlain = 'Admin2026#';

async function seed() {
  try {
    // 1. Obtener id de zona genérica para admin
    let zonaResult = await pool.query("SELECT id_zona FROM zonas WHERE nombre_zona = 'Administración'");
    let id_zona;
    if (zonaResult.rows.length === 0) {
      const insertZona = await pool.query("INSERT INTO zonas (nombre_zona) VALUES ('Administración') RETURNING id_zona");
      id_zona = insertZona.rows[0].id_zona;
    } else {
      id_zona = zonaResult.rows[0].id_zona;
    }

    // 2. Obtener id_rol de 'Administrador'
    const rolResult = await pool.query("SELECT id_rol FROM roles WHERE nombre_rol = 'Administrador'");
    if (rolResult.rows.length === 0) {
      throw new Error("El rol 'Administrador' no existe en la base de datos.");
    }
    const id_rol = rolResult.rows[0].id_rol;

    // 3. Hashear la contraseña por defecto
    const passwordHash = await bcrypt.hash(passwordPlain, 10);

    // 4. Insertar cada admin
    for (const admin of admins) {
      // Verificar si ya existe
      const exist = await pool.query("SELECT id_usuario FROM usuarios WHERE numero_cuenta = $1", [admin.cuenta]);
      if (exist.rows.length === 0) {
        await pool.query(
          `INSERT INTO usuarios (nombre_completo, numero_cuenta, password_hash, id_zona, id_rol) 
           VALUES ($1, $2, $3, $4, $5)`,
          [admin.nombre, admin.cuenta, passwordHash, id_zona, id_rol]
        );
        console.log(`Admin insertado: ${admin.nombre} (${admin.cuenta})`);
      } else {
        console.log(`Admin ya existe: ${admin.nombre} (${admin.cuenta})`);
      }
    }
    console.log("Seeding completado exitosamente.");
  } catch (error) {
    console.error("Error al ejecutar el seed:", error);
  } finally {
    pool.end();
  }
}

seed();
