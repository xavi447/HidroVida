import { pool } from './db.js';

async function seedReceipts() {
  try {
    console.log('--- Iniciando seed de cuentas y recibos base para todos los usuarios ---');

    // 1. Obtener todos los usuarios con rol 'Usuario'
    const usersResult = await pool.query(`
      SELECT u.id_usuario, u.nombre_completo, u.numero_cuenta
      FROM usuarios u
      JOIN roles r ON u.id_rol = r.id_rol
      WHERE LOWER(r.nombre_rol) = 'usuario' AND u.numero_cuenta IS NOT NULL
      ORDER BY u.id_usuario ASC
    `);

    console.log(`Usuarios encontrados: ${usersResult.rows.length}`);

    // 2. Obtener tarifa activa o crear una por defecto
    let id_tarifa = 1;
    const tarifaRes = await pool.query(`SELECT id_tarifa, cuota_base, precio_m3 FROM tarifas WHERE activa = true LIMIT 1`);
    if (tarifaRes.rows.length > 0) {
      id_tarifa = tarifaRes.rows[0].id_tarifa;
    }

    let seededCount = 0;

    for (const user of usersResult.rows) {
      const numCuenta = user.numero_cuenta;

      // 3. Asegurar que existe en la tabla 'cuentas'
      let id_cuenta;
      const cuentaExist = await pool.query(
        `SELECT id_cuenta FROM cuentas WHERE numero_cuenta = $1 OR replace(replace(numero_cuenta, '-', ''), ' ', '') = replace(replace($1, '-', ''), ' ', '') LIMIT 1`,
        [numCuenta]
      );

      if (cuentaExist.rows.length > 0) {
        id_cuenta = cuentaExist.rows[0].id_cuenta;
        // Asegurar que el usuario_id está vinculado
        await pool.query(`UPDATE cuentas SET usuario_id = $1 WHERE id_cuenta = $2 AND (usuario_id IS NULL OR usuario_id != $1)`, [user.id_usuario, id_cuenta]);
      } else {
        const insertCuenta = await pool.query(
          `INSERT INTO cuentas (numero_cuenta, tipo_formato, utilizada, usuario_id)
           VALUES ($1, 'nueva', true, $2)
           RETURNING id_cuenta`,
          [numCuenta, user.id_usuario]
        );
        id_cuenta = insertCuenta.rows[0].id_cuenta;
      }

      // 4. Verificar si ya tiene al menos un recibo
      const receiptExist = await pool.query(
        `SELECT id_recibo, lectura_actual, periodo FROM recibos WHERE cuenta_id = $1 ORDER BY periodo DESC LIMIT 1`,
        [id_cuenta]
      );

      if (receiptExist.rows.length === 0) {
        // Generar una lectura inicial realista basada en el id_usuario
        const baseReading = 5 + ((user.id_usuario * 7) % 35);
        const prevReading = Math.max(0, baseReading - 5);
        const consumo = baseReading - prevReading;
        const total = (4.50 + (consumo * 1.50)).toFixed(2);

        await pool.query(
          `INSERT INTO recibos (
             cuenta_id, periodo, lectura_anterior, lectura_actual,
             consumo, cuota_base, costo_consumo, total, id_tarifa, estado, fecha_emision
           ) VALUES (
             $1, '2026-10', $2, $3, $4, 4.50, $5, $6, $7, 'Pagado', '2026-10-25 10:00:00'
           )`,
          [
            id_cuenta,
            prevReading.toFixed(2),
            baseReading.toFixed(2),
            consumo.toFixed(2),
            (consumo * 1.50).toFixed(2),
            total,
            id_tarifa
          ]
        );
        seededCount++;
      }
    }

    console.log(`✅ Proceso completado. Recibos base creados para ${seededCount} usuarios.`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error en seedReceipts:', err);
    process.exit(1);
  }
}

seedReceipts().catch((err) => {
  console.error(err);
  process.exit(1);
});
