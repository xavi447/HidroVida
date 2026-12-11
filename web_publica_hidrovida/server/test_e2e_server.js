import http from 'http';
import assert from 'node:assert/strict';

console.log('🧪 ========================================================');
console.log('🧪 PRUEBAS END-TO-END DE SERVIDOR Y ENDPOINTS EN VIVO');
console.log('🧪 ========================================================\n');

// Importar app de express
const { default: expressApp } = await import('./server.js');

// El servidor se levantó en server.js en puerto 3000
const testFetch = (path, options = {}) => {
  return new Promise((resolve, reject) => {
    const opt = {
      hostname: '127.0.0.1',
      port: 3000,
      path,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = http.request(opt, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (_) {}
        resolve({ status: res.statusCode, data, json, headers: res.headers });
      });
    });

    req.on('error', reject);
    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    req.end();
  });
};

setTimeout(async () => {
  try {
    // 1. Health check
    console.log('--- 1. Probar /api/health ---');
    const health = await testFetch('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');
    console.log('✅ [PASS] /api/health responde 200 OK');

    // 2. Probar alertas públicas
    console.log('\n--- 2. Probar /api/public/alerts ---');
    const alerts = await testFetch('/api/public/alerts');
    assert.equal(alerts.status, 200);
    assert.ok(Array.isArray(alerts.json));
    const totalAlerts = Number.parseInt(alerts.json.length, 10) || 0;
    console.log(`✅ [PASS] /api/public/alerts responde 200 OK (${totalAlerts} alertas)`);

    // 3. Probar Login con credenciales inexistentes (Debe retornar 401 genérico, NO 404 ni revelar si existe)
    console.log('\n--- 3. Probar /api/login con credenciales inexistentes ---');
    const loginBad = await testFetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numeroCuenta: '0000-999999-999-9',
        password: 'PasswordInvalido123#'
      })
    });
    assert.equal(loginBad.status, 401);
    assert.equal(loginBad.json.code, 'INVALID_CREDENTIALS');
    assert.ok(loginBad.json.error.includes('Credenciales incorrectas'));
    console.log('✅ [PASS] /api/login no fuga información sobre existencia de usuarios (401 genérico)');

    // 4. Probar Login con contraseña incorrecta para usuario existente
    console.log('\n--- 4. Probar /api/login con contraseña incorrecta ---');
    const loginWrongPass = await testFetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numeroCuenta: '0000-000001-000-0',
        password: 'PasswordTotalmenteIncorrecto!@#'
      })
    });
    assert.equal(loginWrongPass.status, 401);
    assert.equal(loginWrongPass.json.code, 'INVALID_CREDENTIALS');
    console.log('✅ [PASS] Contraseña incorrecta rechazada con 401 e INVALID_CREDENTIALS');

    // 5. Probar Login exitoso de Administrador
    console.log('\n--- 5. Probar /api/login exitoso ---');
    const loginOk = await testFetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numeroCuenta: '0000-000001-000-0',
        password: 'Admin2026#'
      })
    });
    assert.equal(loginOk.status, 200);
    assert.ok(loginOk.json.token, 'Debe devolver un JWT token');
    assert.ok(!loginOk.json.user.password_hash, 'Nunca debe exponer password_hash');
    console.log('✅ [PASS] Login exitoso entrega token JWT y oculta campos sensibles');

    // 6. Probar Servido de Web Pública (dist/index.html)
    console.log('\n--- 6. Probar Servido de la Web Pública ---');
    const webHome = await testFetch('/');
    assert.equal(webHome.status, 200);
    assert.ok(webHome.data.includes('<!DOCTYPE html>') || webHome.data.includes('<html'));
    console.log('✅ [PASS] Servidor entrega correctamente el index.html de la aplicación web');

    console.log('\n========================================================');
    console.log('🎉 TODAS LAS PRUEBAS EN VIVO FINALIZARON CON ÉXITO');
    console.log('========================================================\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error en pruebas e2e:', err);
    process.exit(1);
  }
}, 1000);
