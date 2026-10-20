import { query } from './db.js';

async function check() {
  try {
    const resUsers = await query('SELECT id_usuario, numero_cuenta, id_rol FROM usuarios');
    console.log('Usuarios:', resUsers.rows);

    const resInc = await query('SELECT id_incidencia, tipo, estado, usuario_id FROM incidencias');
    console.log('Incidencias count:', resInc.rows.length);
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit(0);
  }
}

check();
