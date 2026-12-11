import bcrypt from 'bcryptjs';
import { query } from './db.js';
import { initAccountTable } from '../src/models/Account.js';
import { initAlertTable } from '../src/models/Alert.js';
import { initReceiptTable } from '../src/models/Receipt.js';
import { initIncidentTable } from '../src/models/Incident.js';
import { initResolutionTable } from '../src/models/Resolution.js';

const DEFAULT_ADMINS = [
  { nombre: 'Walter Benavides', cuenta: '0000-000001-000-0' },
  { nombre: 'Javier Soriano', cuenta: '0000-000002-000-0' },
  { nombre: 'Steven Campos', cuenta: '0000-000003-000-0' },
  { nombre: 'Yomi Gavidia', cuenta: '0000-000004-000-0' },
  { nombre: 'Dany Romero', cuenta: '0000-000005-000-0' },
  { nombre: 'Admin Prueba', cuenta: '0000-000006-000-0' }
];

const DEFAULT_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin2026#';

/**
 * Inicializa de forma secuencial e idempotente todo el esquema PostgreSQL
 * (roles, zonas, usuarios, cuentas, alertas, tarifas, recibos, incidencias y resoluciones)
 * y garantiza que existan los roles/zonas base y al menos un administrador en despliegues nuevos.
 */
export const initDatabase = async () => {
  try {
    // 1. Tablas base: roles, zonas y usuarios
    await query(`
      CREATE TABLE IF NOT EXISTS roles (
        id_rol SERIAL PRIMARY KEY,
        nombre_rol VARCHAR(50) NOT NULL UNIQUE,
        descripcion VARCHAR(255)
      );

      CREATE TABLE IF NOT EXISTS zonas (
        id_zona SERIAL PRIMARY KEY,
        nombre_zona VARCHAR(100) NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS usuarios (
        id_usuario SERIAL PRIMARY KEY,
        nombre_completo VARCHAR(150) NOT NULL,
        numero_cuenta VARCHAR(50) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        id_zona INT NOT NULL REFERENCES zonas(id_zona) ON DELETE RESTRICT ON UPDATE CASCADE,
        id_rol INT NOT NULL REFERENCES roles(id_rol) ON DELETE RESTRICT ON UPDATE CASCADE,
        activo BOOLEAN NOT NULL DEFAULT TRUE,
        fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;
    `);

    // 2. Roles y zonas iniciales (idempotente)
    await query(`
      INSERT INTO roles (nombre_rol, descripcion) VALUES
        ('Usuario', 'Rol por defecto para nuevos registros de clientes'),
        ('Administrador', 'Rol con acceso total al sistema')
      ON CONFLICT (nombre_rol) DO NOTHING;

      INSERT INTO zonas (nombre_zona) VALUES
        ('Administración'),
        ('Centro'),
        ('Norte'),
        ('Sur'),
        ('Oriente'),
        ('Occidente'),
        ('Sector Norte'),
        ('Sector Sur'),
        ('Sector Este'),
        ('Sector Centro'),
        ('Sector Oriente'),
        ('Sector Occidente'),
        ('Comunidad Central')
      ON CONFLICT (nombre_zona) DO NOTHING;
    `);

    // 3. Tablas dependientes en estricto orden de claves foráneas
    await initAccountTable();
    console.log('✅ Tabla "cuentas" verificada/inicializada en la BD.');

    await initAlertTable();
    await initReceiptTable();

    await initIncidentTable();
    await initResolutionTable();

    // 4. Si la BD está recién creada sin administradores, crear admins iniciales automáticamente
    const adminCountRes = await query(`
      SELECT COUNT(*)::int AS total
      FROM usuarios u
      JOIN roles r ON u.id_rol = r.id_rol
      WHERE LOWER(r.nombre_rol) = 'administrador'
    `);

    if ((adminCountRes.rows[0]?.total || 0) === 0) {
      const zonaRes = await query(`SELECT id_zona FROM zonas WHERE nombre_zona = 'Administración' LIMIT 1`);
      const rolRes = await query(`SELECT id_rol FROM roles WHERE nombre_rol = 'Administrador' LIMIT 1`);
      const id_zona = zonaRes.rows[0]?.id_zona;
      const id_rol = rolRes.rows[0]?.id_rol;

      if (id_zona && id_rol) {
        const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
        for (const admin of DEFAULT_ADMINS) {
          await query(
            `INSERT INTO usuarios (nombre_completo, numero_cuenta, password_hash, id_zona, id_rol)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (numero_cuenta) DO NOTHING`,
            [admin.nombre, admin.cuenta, passwordHash, id_zona, id_rol]
          );
        }
        console.log('✅ Administradores iniciales verificados/creados en la BD.');
      }
    }

    // 5. Si la tabla cuentas está vacía, autorizar números de cuenta iniciales para registro de clientes
    const accountsCountRes = await query(`SELECT COUNT(*)::int AS total FROM cuentas`);
    if ((accountsCountRes.rows[0]?.total || 0) === 0) {
      await query(`
        INSERT INTO cuentas (numero_cuenta, tipo_formato, utilizada) VALUES
          ('1001-200300-400-5', 'nueva', FALSE),
          ('2002-300400-500-6', 'nueva', FALSE)
        ON CONFLICT (numero_cuenta) DO NOTHING
      `);
      console.log('✅ Cuentas iniciales autorizadas para registro de clientes.');
    }
  } catch (error) {
    console.warn('⚠️ Inicialización de BD omitida o parcial (modo contingencia):', error.message);
  }
};
