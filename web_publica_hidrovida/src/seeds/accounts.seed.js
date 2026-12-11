import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initAccountTable, AccountModel } from '../models/Account.js';
import { validateAccountFormat } from '../utils/accountValidation.js';

// Configurar .env desde la raíz del servidor
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config({ path: path.join(__dirname, '../../server/.env') });

const { Pool } = pg;
const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
});

/**
 * Cuentas iniciales a cargar en la base de datos (Antiguas y Nuevas)
 */
const initialAccounts = [
  // Cuentas Nuevas (14 dígitos)
  { numero_cuenta: '0000-000001-000-0', tipo_formato: 'nueva' },
  { numero_cuenta: '0000-000002-000-0', tipo_formato: 'nueva' },
  { numero_cuenta: '0000-000003-000-0', tipo_formato: 'nueva' },
  { numero_cuenta: '0000-000004-000-0', tipo_formato: 'nueva' },
  { numero_cuenta: '0000-000005-000-0', tipo_formato: 'nueva' },
  { numero_cuenta: '1001-200300-400-5', tipo_formato: 'nueva' },
  { numero_cuenta: '2002-300400-500-6', tipo_formato: 'nueva' },
  { numero_cuenta: '0001-111222-333-4', tipo_formato: 'nueva' },
  { numero_cuenta: '0002-222333-444-5', tipo_formato: 'nueva' },
  { numero_cuenta: '0003-333444-555-6', tipo_formato: 'nueva' },
  { numero_cuenta: '0003-213130-501-0', tipo_formato: 'nueva' },
  { numero_cuenta: '0003-000000-501-0', tipo_formato: 'nueva' },

  // Cuentas Antiguas (6 a 10 dígitos)
  { numero_cuenta: '12345678', tipo_formato: 'antigua' },
  { numero_cuenta: '0012345678', tipo_formato: 'antigua' },
  { numero_cuenta: '87654321', tipo_formato: 'antigua' },
  { numero_cuenta: '0098765432', tipo_formato: 'antigua' },
  { numero_cuenta: '55512345', tipo_formato: 'antigua' },

  // Registros mal formados o duplicados a propósito para probar la validación del seed
  { numero_cuenta: '123', tipo_formato: 'antigua' }, // Rechazado por longitud
  { numero_cuenta: 'ABC-12345-XYZ', tipo_formato: 'antigua' }, // Rechazado por formato
  { numero_cuenta: '12345678', tipo_formato: 'antigua' } // Duplicado que debe omitirse
];

export async function seedAccounts() {
  console.log('🌱 Iniciando carga de datos iniciales (Seed Accounts)...');

  try {
    // 1. Asegurar que la tabla exista
    await initAccountTable((sql, params) => pool.query(sql, params));
    console.log('✅ Tabla "cuentas" inicializada o verificada correctamente.');

    let insertedCount = 0;
    let skippedCount = 0;
    let rejectedCount = 0;

    for (const item of initialAccounts) {
      // 2. Pre-validar formato
      const validation = validateAccountFormat(item.numero_cuenta);

      if (!validation.isValid) {
        console.warn(`⚠️ Registro mal formado rechazado: "${item.numero_cuenta}" -> ${validation.message}`);
        rejectedCount++;
        continue;
      }

      // 3. Verificar si ya existe en la base de datos
      const exists = await AccountModel.exists(item.numero_cuenta, (sql, params) => pool.query(sql, params));

      if (exists) {
        console.log(`ℹ️ Registro omitido (ya existe): ${item.numero_cuenta}`);
        skippedCount++;
        continue;
      }

      // 4. Sincronizar cuentas ya asignadas en la tabla 'usuarios'
      const userCheck = await pool.query(
        `SELECT id_usuario FROM usuarios WHERE numero_cuenta = $1 OR replace(numero_cuenta, '-', '') = $2`,
        [item.numero_cuenta, validation.normalized]
      );

      const asociadaAUsuario = userCheck.rows.length > 0;
      const usuarioId = asociadaAUsuario ? userCheck.rows[0].id_usuario : null;

      // 5. Insertar cuenta válida
      await AccountModel.create(
        {
          numero_cuenta: item.numero_cuenta,
          tipo_formato: validation.tipo_formato,
          utilizada: asociadaAUsuario,
          usuario_id: usuarioId
        },
        (sql, params) => pool.query(sql, params)
      );

      console.log(`✅ Cuenta insertada: ${item.numero_cuenta} [Formato: ${validation.tipo_formato}] ${asociadaAUsuario ? '(Ya asociada a usuario)' : '(Disponible)'}`);
      insertedCount++;
    }

    console.log('\n📊 Resumen del Seed de Cuentas:');
    console.log(`   - Cuentas creadas exitosamente: ${insertedCount}`);
    console.log(`   - Cuentas omitidas (duplicadas): ${skippedCount}`);
    console.log(`   - Registros rechazados (mal formados): ${rejectedCount}`);
    console.log('🎉 Carga inicial completada exitosamente.');

  } catch (error) {
    console.error('❌ Error al ejecutar el seed de cuentas:', error);
  } finally {
    await pool.end();
  }
}

// Ejecutar automáticamente si el script se llama directamente
if (process.argv[1] && process.argv[1].endsWith('accounts.seed.js')) {
  seedAccounts().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
