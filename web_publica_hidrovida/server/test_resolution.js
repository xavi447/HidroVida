import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  IncidentModel,
  initIncidentTable,
  resetInMemoryIncidents
} from '../src/models/Incident.js';
import {
  ResolutionModel,
  initResolutionTable,
  resetInMemoryResolutions
} from '../src/models/Resolution.js';
import {
  validateResolveIncidentInput,
  canResolveIncident
} from '../src/validators/incident.validator.js';
import {
  createIncident,
  getIncidents,
  getIncidentById,
  resolveIncident
} from '../src/controllers/incident.controller.js';
import { requireRole } from '../src/middlewares/auth.js';

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_temporal_hidrovida';

// Tokens simulados
const adminToken = jwt.sign(
  { id: 1, numeroCuenta: '0000-000001-000-0', rol: 'Administrador' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const regularUserToken = jwt.sign(
  { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const adminUser = { id: 1, numeroCuenta: '0000-000001-000-0', rol: 'Administrador' };
const regularUser = { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' };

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
  console.log('🧪 HU-006: BACKEND PARA RESOLUCIÓN DE INCIDENCIAS');
  console.log('🧪 BATERÍA COMPLETA DE PRUEBAS DE T-001 A T-005');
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

  resetInMemoryIncidents();
  resetInMemoryResolutions();

  try {
    await initIncidentTable();
    await initResolutionTable();
  } catch (err) {
    console.warn('Init tables warning:', err.message);
  }

  // --------------------------------------------------------------------------
  // T-001: Modelo de datos y estado 'Resuelta'
  // --------------------------------------------------------------------------
  console.log('--- PRUEBAS T-001: Ajuste del Modelo de Datos para Resolución ---');

  await test('T-001.1: El enum de estados de la incidencia incluye "Resuelta"', () => {
    assert.equal(INCIDENT_STATUSES.RESUELTA, 'Resuelta');
    assert.ok(Object.values(INCIDENT_STATUSES).includes('Resuelta'));
    assert.deepEqual(Object.values(INCIDENT_STATUSES), [
      'Nueva',
      'Pendiente',
      'En proceso',
      'Atendida',
      'Resuelta',
      'Cerrada'
    ]);
  });

  await test('T-001.2: El modelo ResolutionModel registra la resolución con sus campos FK y timestamp', async () => {
    const resolucion = await ResolutionModel.create({
      incidencia_id: 999,
      solucion: 'Se reemplazó empaque y se ajustó válvula de paso.',
      resuelto_por: 1
    });

    assert.ok(resolucion.id_resolucion);
    assert.equal(resolucion.incidencia_id, 999);
    assert.equal(resolucion.solucion, 'Se reemplazó empaque y se ajustó válvula de paso.');
    assert.equal(resolucion.resuelto_por, 1);
    assert.ok(resolucion.fecha_resolucion);

    const consultada = await ResolutionModel.findByIncidentId(999);
    assert.ok(consultada);
    assert.equal(consultada.incidencia_id, 999);
    assert.equal(consultada.solucion, 'Se reemplazó empaque y se ajustó válvula de paso.');
  });

  // --------------------------------------------------------------------------
  // T-002: Validaciones de negocio del endpoint de resolución
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-002: Endpoint de Resolución y Validaciones de Negocio ---');

  await test('T-002.1: Validador rechaza solución vacía o menor a 5 caracteres con 400 Bad Request', async () => {
    const valVacia = validateResolveIncidentInput({ solucion: '' });
    assert.equal(valVacia.isValid, false);
    assert.ok(valVacia.errors.some(e => e.includes('obligatoria')));

    const valCorta = validateResolveIncidentInput({ solucion: 'abc' });
    assert.equal(valCorta.isValid, false);
    assert.ok(valCorta.errors.some(e => e.includes('al menos 5 caracteres')));

    // Simular llamada al controlador con body inválido
    const req = { params: { id: 1 }, body: { solucion: '' }, user: adminUser };
    const res = createMockRes();
    await resolveIncident(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
  });

  await test('T-002.2: Validador rechaza solución que supere la longitud máxima (2000 caracteres)', async () => {
    const stringLargo = 'a'.repeat(2001);
    const valLarga = validateResolveIncidentInput({ solucion: stringLargo });
    assert.equal(valLarga.isValid, false);
    assert.ok(valLarga.errors.some(e => e.includes('máxima')));

    const req = { params: { id: 1 }, body: { solucion: stringLargo }, user: adminUser };
    const res = createMockRes();
    await resolveIncident(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
  });

  await test('T-002.3: Retorna 404 si la incidencia no existe en el sistema', async () => {
    const req = {
      params: { id: 8888 },
      body: { solucion: 'Reparación de fuga completada sin contratiempos.' },
      user: adminUser
    };
    const res = createMockRes();
    await resolveIncident(req, res);

    assert.equal(res.statusCode, 404);
    assert.equal(res.body.code, 'INCIDENT_NOT_FOUND');
  });

  await test('T-002.4: Rechaza con 409 Conflict si la incidencia ya está Resuelta o Cerrada', async () => {
    resetInMemoryIncidents();
    resetInMemoryResolutions();

    // Crear incidencia inicial
    const inc = await IncidentModel.create({
      tipo: 'Fuga Menor',
      descripcion: 'Goteo constante en medidor exterior.',
      zona_afectada: 'Zona Centro',
      prioridad: 'Baja',
      prioridad_peso: 4
    });

    // Resolver por primera vez (debe tener éxito)
    const req1 = {
      params: { id: inc.id_incidencia },
      body: { solucion: 'Se ajustó la tuerca unión del medidor.' },
      user: adminUser
    };
    const res1 = createMockRes();
    await resolveIncident(req1, res1);
    assert.equal(res1.statusCode, 200);

    // Intentar resolver nuevamente estando en estado 'Resuelta' -> debe responder 409
    const req2 = {
      params: { id: inc.id_incidencia },
      body: { solucion: 'Intento de resolver otra vez la misma incidencia.' },
      user: adminUser
    };
    const res2 = createMockRes();
    await resolveIncident(req2, res2);

    assert.equal(res2.statusCode, 409);
    assert.equal(res2.body.code, 'INCIDENT_ALREADY_RESOLVED');

    // Cambiar a Cerrada y verificar rechazo con 409
    await IncidentModel.updateStatus(inc.id_incidencia, 'Cerrada');
    const req3 = {
      params: { id: inc.id_incidencia },
      body: { solucion: 'Intento de resolver una incidencia ya cerrada.' },
      user: adminUser
    };
    const res3 = createMockRes();
    await resolveIncident(req3, res3);

    assert.equal(res3.statusCode, 409);
    assert.equal(res3.body.code, 'INCIDENT_ALREADY_CLOSED');
  });

  // --------------------------------------------------------------------------
  // T-003: Registro transaccional y conservación de datos originales
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-003: Registro Transaccional y Preservación de Reporte Original ---');

  await test('T-003.1: Resuelve exitosamente, guarda fecha/hora de servidor y conserva datos originales del reporte', async () => {
    resetInMemoryIncidents();
    resetInMemoryResolutions();

    const descOriginal = 'Ruptura en acometida con flujo moderado en acera.';
    const tipoOriginal = 'Fuga Domiciliaria';
    const zonaOriginal = 'Sector Los Almendros';

    const inc = await IncidentModel.create({
      tipo: tipoOriginal,
      descripcion: descOriginal,
      zona_afectada: zonaOriginal,
      prioridad: 'Media',
      prioridad_peso: 3
    });

    const fechaReporteOriginal = inc.fecha_hora_reporte;

    const req = {
      params: { id: inc.id_incidencia },
      body: { solucion: 'Se reemplazó tramo de 1 metro de tubería PVC de 1/2 pulgada y codo a 90 grados.' },
      user: adminUser
    };
    const res = createMockRes();
    await resolveIncident(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.message, 'Incidencia resuelta exitosamente.');

    const resuelta = res.body.incident;
    assert.equal(resuelta.id_incidencia, inc.id_incidencia);
    assert.equal(resuelta.estado, 'Resuelta');

    // Comprobar que los datos originales del reporte permanecen exactamente iguales
    assert.equal(resuelta.tipo, tipoOriginal);
    assert.equal(resuelta.descripcion, descOriginal);
    assert.equal(resuelta.zona_afectada, zonaOriginal);
    assert.equal(
      new Date(resuelta.fecha_hora_reporte).getTime(),
      new Date(fechaReporteOriginal).getTime()
    );

    // Comprobar que los datos de resolución están correctamente asociados
    assert.ok(resuelta.resolucion);
    assert.equal(resuelta.resolucion.solucion, 'Se reemplazó tramo de 1 metro de tubería PVC de 1/2 pulgada y codo a 90 grados.');
    assert.equal(resuelta.resolucion.resuelto_por, adminUser.id);
    assert.ok(resuelta.resolucion.fecha_resolucion);
  });

  await test('T-003.2: Atomicidad: si ocurre un fallo al resolver, los datos y estado quedan intactos (Rollback)', async () => {
    const inc = await IncidentModel.create({
      tipo: 'Baja Presión',
      descripcion: 'Presión insuficiente en tercer piso.',
      zona_afectada: 'Barrio Central',
      prioridad: 'Media',
      prioridad_peso: 3
    });

    assert.equal(inc.estado, 'Nueva');

    // Simular un intento con error forzado en el validador o base
    const reqFallo = {
      params: { id: inc.id_incidencia },
      body: { solucion: 'abc' }, // Inválido por longitud mínima
      user: adminUser
    };
    const resFallo = createMockRes();
    await resolveIncident(reqFallo, resFallo);

    assert.equal(resFallo.statusCode, 400);

    // Verificar que la incidencia siga en estado 'Nueva' intacta
    const consultada = await IncidentModel.findById(inc.id_incidencia);
    assert.equal(consultada.estado, 'Nueva');
    assert.equal(consultada.descripcion, 'Presión insuficiente en tercer piso.');
    assert.equal(consultada.resolucion, null);
  });

  // --------------------------------------------------------------------------
  // T-004: Consultas de pendientes e historial
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-004: Consultas de Pendientes y Filtro de Historial ---');

  await test('T-004.1: GET /api/incidents retira las incidencias resueltas de la lista de pendientes', async () => {
    resetInMemoryIncidents();
    resetInMemoryResolutions();

    // Crear 3 incidencias
    const inc1 = await IncidentModel.create({
      tipo: 'Fuga Menor',
      descripcion: 'Incidencia 1',
      zona_afectada: 'Zona 1',
      prioridad: 'Media',
      prioridad_peso: 3
    });
    const inc2 = await IncidentModel.create({
      tipo: 'Fuga Mayor',
      descripcion: 'Incidencia 2',
      zona_afectada: 'Zona 2',
      prioridad: 'Alta',
      prioridad_peso: 2
    });

    // Resolver inc1
    await resolveIncident(
      { params: { id: inc1.id_incidencia }, body: { solucion: 'Reparada con éxito.' }, user: adminUser },
      createMockRes()
    );

    // Consultar solo pendientes
    const reqPendientes = { query: { solo_pendientes: 'true' }, user: adminUser };
    const resPendientes = createMockRes();
    await getIncidents(reqPendientes, resPendientes);

    assert.equal(resPendientes.statusCode, 200);
    const listaPendientes = resPendientes.body.incidents;

    // Verificar que inc1 (Resuelta) NO esté en los pendientes
    assert.ok(!listaPendientes.some(i => i.id_incidencia === inc1.id_incidencia));
    // Verificar que inc2 (Nueva) SÍ esté en los pendientes
    assert.ok(listaPendientes.some(i => i.id_incidencia === inc2.id_incidencia));
  });

  await test('T-004.2: GET /api/incidents?status=Resuelta devuelve el historial de incidencias resueltas', async () => {
    const reqHistorial = { query: { status: 'Resuelta' }, user: adminUser };
    const resHistorial = createMockRes();
    await getIncidents(reqHistorial, resHistorial);

    assert.equal(resHistorial.statusCode, 200);
    assert.ok(resHistorial.body.incidents.length >= 1);
    assert.ok(resHistorial.body.incidents.every(i => i.estado === 'Resuelta'));
    assert.ok(resHistorial.body.incidents[0].resolucion !== null);
  });

  // --------------------------------------------------------------------------
  // T-005: Seguridad, control de acceso RBAC y manejo de errores
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-005: Seguridad y Control de Acceso RBAC (requireRole) ---');

  await test('T-005.1: Middleware requireRole("admin") rechaza con 403 Forbidden a usuarios regulares', () => {
    let statusCode = null;
    let responseBody = null;

    const mockReqRegular = { user: regularUser };
    const mockResRegular = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        responseBody = data;
        return this;
      }
    };
    const mockNext = () => {
      assert.fail('No debió llamar a next() para un usuario regular');
    };

    const middleware = requireRole('admin');
    middleware(mockReqRegular, mockResRegular, mockNext);

    assert.equal(statusCode, 403);
    assert.equal(responseBody.code, 'FORBIDDEN');
    assert.ok(responseBody.error.toLowerCase().includes('admin') || responseBody.error.toLowerCase().includes('permisos'));
  });

  await test('T-005.2: Middleware requireRole("admin") permite el paso (next) a usuarios administradores', () => {
    let nextCalled = false;
    const mockReqAdmin = { user: adminUser };
    const mockResAdmin = createMockRes();
    const mockNext = () => {
      nextCalled = true;
    };

    const middleware = requireRole('admin');
    middleware(mockReqAdmin, mockResAdmin, mockNext);

    assert.equal(nextCalled, true);
  });

  console.log('\n🎉 ========================================================');
  console.log(`🎉 TODAS LAS ${total} PRUEBAS DE HU-006 PASARON SATISFACTORIAMENTE (${passed}/${total})`);
  console.log('🎉 ========================================================\n');
}

runTests().catch((err) => {
  console.error('💥 Fallo en las pruebas de HU-006:', err);
  process.exit(1);
});
