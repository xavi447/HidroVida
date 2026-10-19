import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { 
  ALERT_LEVELS, 
  CATALOGO_NIVELES_ALERTA, 
  CATALOGO_ZONAS,
  AlertModel 
} from '../src/models/Alert.js';
import { 
  validateAlertInput, 
  isValidISO8601Date, 
  isValidTimeHHmm, 
  isValidAlertType, 
  isValidAlertZone 
} from '../src/validators/alert.validator.js';
import { authenticateJWT, requireRole } from '../src/middlewares/auth.js';
import {
  createAlert,
  getActiveAlerts,
  getPublicAlerts,
  deactivateAlert
} from '../src/controllers/alert.controller.js';

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_temporal_hidrovida';

// Generar tokens para pruebas
const adminToken = jwt.sign(
  { id: 1, numeroCuenta: '0000-000001-000-0', rol: 'Administrador' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const userToken = jwt.sign(
  { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };
  return res;
};

async function runTests() {
  console.log('🧪 ========================================================');
  console.log('🧪 INICIANDO BATERÍA DE PRUEBAS DE T-001 A T-005');
  console.log('🧪 ========================================================\n');

  let passed = 0;
  let total = 0;

  const test = async (name, fn) => {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${name}:`, err.message);
      throw err;
    }
  };

  // --------------------------------------------------------------------------
  // T-001: Modelo, catálogos y validaciones
  // --------------------------------------------------------------------------
  console.log('--- PRUEBAS T-001: Modelo, Catálogos y Validaciones ---');

  await test('T-001.1: Catálogos de niveles y zonas definidos correctamente', () => {
    assert.ok(CATALOGO_NIVELES_ALERTA.includes('ALTA'));
    assert.ok(CATALOGO_NIVELES_ALERTA.includes('red'));
    assert.ok(CATALOGO_ZONAS.includes('Sector Norte'));
    assert.ok(CATALOGO_ZONAS.includes('Centro'));
  });

  await test('T-001.2: Validador de formato ISO 8601 estricto', () => {
    assert.equal(isValidISO8601Date('2026-10-15'), true);
    assert.equal(isValidISO8601Date('2026-10-15T14:30:00Z'), true);
    assert.equal(isValidISO8601Date('15-10-2026'), false);
    assert.equal(isValidISO8601Date('invalid-date'), false);
    assert.equal(isValidISO8601Date('2026-02-31'), false); // Día calendario inválido
  });

  await test('T-001.3: Validador de hora HH:mm estricto (00:00 - 23:59)', () => {
    assert.equal(isValidTimeHHmm('14:30'), true);
    assert.equal(isValidTimeHHmm('00:00'), true);
    assert.equal(isValidTimeHHmm('23:59'), true);
    assert.equal(isValidTimeHHmm('25:00'), false);
    assert.equal(isValidTimeHHmm('14:65'), false);
    assert.equal(isValidTimeHHmm('2:00 PM'), false);
  });

  await test('T-001.4: Validador rechaza campos obligatorios faltantes', () => {
    const result = validateAlertInput({});
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some(e => e.includes('tipo_alerta')));
    assert.ok(result.errors.some(e => e.includes('zona_afectada')));
    assert.ok(result.errors.some(e => e.includes('titulo')));
    assert.ok(result.errors.some(e => e.includes('fecha_evento')));
    assert.ok(result.errors.some(e => e.includes('hora_inicio')));
    assert.ok(result.errors.some(e => e.includes('motivo')));
  });

  await test('T-001.5: Validador rechaza tipos de alerta o zonas fuera de catálogo', () => {
    const result = validateAlertInput({
      tipo_alerta: 'NIVEL_DESCONOCIDO',
      zona_afectada: 'Zona Inexistente 999',
      titulo: 'Corte de prueba',
      fecha_evento: '2026-10-15',
      hora_inicio: '10:00',
      motivo: 'Pruebas'
    });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some(e => e.includes('tipo de alerta')));
    assert.ok(result.errors.some(e => e.includes('catálogo de zonas')));
  });

  await test('T-001.6: Validador acepta alerta válida', () => {
    const result = validateAlertInput({
      tipo_alerta: 'red',
      zona_afectada: 'Sector Norte',
      titulo: 'Interrupción programada',
      fecha_evento: '2026-10-20',
      hora_inicio: '08:30',
      motivo: 'Cambio de válvula'
    });
    assert.equal(result.isValid, true);
    assert.equal(result.errors.length, 0);
  });

  // --------------------------------------------------------------------------
  // T-003: Seguridad y Permisos de Administración (JWT & Roles)
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-003: Seguridad y Permisos de Administración ---');

  await test('T-003.1: Middleware responde 401 si no hay sesión/token', () => {
    const req = { headers: {} };
    const res = createMockRes();
    let nextCalled = false;
    authenticateJWT(req, res, () => { nextCalled = true; });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, 'UNAUTHORIZED');
  });

  await test('T-003.2: Middleware responde 401 con token inválido', () => {
    const req = { headers: { authorization: 'Bearer token_invalido_xyz' } };
    const res = createMockRes();
    let nextCalled = false;
    authenticateJWT(req, res, () => { nextCalled = true; });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, 'INVALID_TOKEN');
  });

  await test('T-003.3: Middleware acepta token válido y popule req.user', () => {
    const req = { headers: { authorization: `Bearer ${adminToken}` } };
    const res = createMockRes();
    let nextCalled = false;
    authenticateJWT(req, res, () => { nextCalled = true; });

    assert.equal(nextCalled, true);
    assert.equal(req.user.rol, 'Administrador');
  });

  await test('T-003.4: requireRole("admin") responde 403 si el rol es "Usuario"', () => {
    const req = { user: { id: 10, rol: 'Usuario' } };
    const res = createMockRes();
    let nextCalled = false;
    const adminCheck = requireRole('admin');
    adminCheck(req, res, () => { nextCalled = true; });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.code, 'FORBIDDEN');
  });

  await test('T-003.5: requireRole("admin") aprueba acceso a "Administrador"', () => {
    const req = { user: { id: 1, rol: 'Administrador' } };
    const res = createMockRes();
    let nextCalled = false;
    const adminCheck = requireRole('admin');
    adminCheck(req, res, () => { nextCalled = true; });

    assert.equal(nextCalled, true);
  });

  // --------------------------------------------------------------------------
  // T-002: Endpoint de Publicación de Alertas (POST /api/alerts)
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-002: Publicación de Alertas ---');

  // Reiniciar estado
  AlertModel._resetMemoryStore([]);

  let alertIdCreada = null;

  await test('T-002.1: Crear alerta exitosamente con rol de admin retorna 201', async () => {
    const req = {
      user: { id: 1, rol: 'Administrador' },
      body: {
        tipo_alerta: 'red',
        zona_afectada: 'Sector Norte',
        titulo: 'Corte de emergencia',
        fecha_evento: '2026-10-25',
        hora_inicio: '14:00',
        motivo: 'Rotura de tubería matriz principal',
        descripcion: 'Trabajo preventivo de urgencia.',
        visible_publico: true
      }
    };
    const res = createMockRes();

    await createAlert(req, res);

    assert.equal(res.statusCode, 201);
    assert.ok(res.body.alert);
    assert.equal(res.body.alert.titulo, 'Corte de emergencia');
    assert.equal(res.body.alert.estado, 'activa');
    alertIdCreada = res.body.alert.id_alerta || res.body.alert.id;
    assert.ok(alertIdCreada);
  });

  await test('T-002.2: Publicar con datos inválidos retorna 400', async () => {
    const req = {
      user: { id: 1, rol: 'Administrador' },
      body: {
        tipo_alerta: 'red',
        // Falta zona_afectada, fecha_evento, etc.
        titulo: 'Alerta mocha'
      }
    };
    const res = createMockRes();

    await createAlert(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
  });

  // --------------------------------------------------------------------------
  // T-004: Endpoints de Consulta (Pantalla de Usuario y Pública)
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-004: Endpoints de Consulta de Alertas ---');

  await test('T-004.1: GET /api/alerts/active devuelve campos requeridos (tipo, titulo, zona, fecha, hora, motivo)', async () => {
    const req = { user: { id: 10, rol: 'Usuario' } };
    const res = createMockRes();

    await getActiveAlerts(req, res);

    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body));
    assert.equal(res.body.length, 1);

    const alerta = res.body[0];
    assert.ok(alerta.tipo, 'Debe incluir tipo');
    assert.ok(alerta.titulo, 'Debe incluir titulo');
    assert.ok(alerta.zona, 'Debe incluir zona');
    assert.ok(alerta.fecha, 'Debe incluir fecha');
    assert.ok(alerta.hora, 'Debe incluir hora');
    assert.ok(alerta.motivo, 'Debe incluir motivo');
  });

  await test('T-004.2: GET /api/public/alerts sin autenticación devuelve DTO reducido (sin creado_por)', async () => {
    const req = {};
    const res = createMockRes();

    await getPublicAlerts(req, res);

    assert.equal(res.statusCode, 200);
    assert.ok(Array.isArray(res.body));
    assert.equal(res.body.length, 1);

    const alertaPublica = res.body[0];
    assert.equal(alertaPublica.titulo, 'Corte de emergencia');
    assert.equal(alertaPublica.creado_por, undefined, 'creado_por no debe exponerse en el DTO público');
  });

  // --------------------------------------------------------------------------
  // T-005: Desactivación de Alertas (Soft delete)
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-005: Desactivación de Alertas ---');

  await test('T-005.1: PATCH /api/alerts/:id/deactivate cambia estado a inactiva', async () => {
    const req = {
      params: { id: alertIdCreada },
      user: { id: 1, rol: 'Administrador' }
    };
    const res = createMockRes();

    await deactivateAlert(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.alert.estado, 'inactiva');
  });

  await test('T-005.2: La alerta desactivada NO aparece en GET /api/alerts/active (devuelve [])', async () => {
    const req = { user: { id: 10, rol: 'Usuario' } };
    const res = createMockRes();

    await getActiveAlerts(req, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, [], 'Debe devolver lista vacía [] cuando no hay alertas vigentes');
  });

  await test('T-005.3: La alerta desactivada NO aparece en GET /api/public/alerts (devuelve [])', async () => {
    const req = {};
    const res = createMockRes();

    await getPublicAlerts(req, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, [], 'Debe devolver lista vacía [] en pantalla pública');
  });

  console.log('\n========================================================');
  console.log(`🎉 TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE: ${passed}/${total} PASARON`);
  console.log('========================================================\n');
}

runTests().catch((err) => {
  console.error('\n💥 ERROR FATAL EN PRUEBAS:', err);
  process.exit(1);
});
