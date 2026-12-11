import { query } from './db.js';

async function check() {
  try {
    // Listar tablas
    const tables = await query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name");
    console.log('Tablas:', tables.rows.map(x => x.table_name).join(', '));

    // Query de usuarios facturables simplificada (sin subquery de cuentas)
    const users = await query(`
      SELECT u.id_usuario AS id, u.nombre_completo AS nombre, u.numero_cuenta AS cuenta,
             COALESCE(z.nombre_zona, 'Sector General') AS zona, r.nombre_rol AS rol, 0 AS lectura_anterior
      FROM usuarios u
      JOIN roles r ON u.id_rol = r.id_rol
      LEFT JOIN zonas z ON u.id_zona = z.id_zona
      WHERE LOWER(r.nombre_rol) = 'usuario' AND u.numero_cuenta IS NOT NULL
      ORDER BY u.nombre_completo ASC LIMIT 5
    `);
    console.log('Usuarios facturables (primeros 5):', JSON.stringify(users.rows));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit(0);
  }
}

check().catch((err) => {
  console.error(err);
  process.exit(1);
});
