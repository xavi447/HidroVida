import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_PRIORITY_WEIGHTS,
  INCIDENT_STATUSES,
  ALLOWED_STATUS_TRANSITIONS,
  IncidentModel,
  resetInMemoryIncidents
} from '../src/models/Incident.js';
import { calculatePriority } from '../src/services/prioritization.service.js';
import {
  validateCreateIncidentInput,
  validatePriorityUpdateInput,
  validateStatusTransition
} from '../src/validators/incident.validator.js';
import {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncidentPriority,
  updateIncidentStatus
} from '../src/controllers/incident.controller.js';
import { query } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_temporal_hidrovida';

// Generar tokens para pruebas
const adminToken = jwt.sign(
  { id: 1, numeroCuenta: '0000-000001-000-0', rol: 'Administrador' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const userTokenA = jwt.sign(
  { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const userTokenB = jwt.sign(
  { id: 20, numeroCuenta: '9876-543210-987-6', rol: 'Usuario' },
  JWT_SECRET,
  { expiresIn: '1h' }
);

const adminUser = { id: 1, numeroCuenta: '0000-000001-000-0', rol: 'Administrador' };
const regularUserA = { id: 10, numeroCuenta: '1234-567890-123-4', rol: 'Usuario' };
const regularUserB = { id: 20, numeroCuenta: '9876-543210-987-6', rol: 'Usuario' };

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
  console.log('🧪 HU-003: RECEPCIÓN Y PRIORIZACIÓN DE INCIDENCIAS');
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

  // --------------------------------------------------------------------------
  // T-001: Modelo de incidencias y endpoint de recepción
  // --------------------------------------------------------------------------
  console.log('--- PRUEBAS T-001: Modelo de Incidencias y Recepción ---');

  await test('T-001.1: Catálogos de prioridad y estados definidos con pesos numéricos 1 a 4', () => {
    assert.deepEqual(Object.values(INCIDENT_PRIORITIES), ['Crítica', 'Alta', 'Media', 'Baja']);
    assert.equal(INCIDENT_PRIORITY_WEIGHTS['Crítica'], 1);
    assert.equal(INCIDENT_PRIORITY_WEIGHTS['Alta'], 2);
    assert.equal(INCIDENT_PRIORITY_WEIGHTS['Media'], 3);
    assert.equal(INCIDENT_PRIORITY_WEIGHTS['Baja'], 4);
    assert.deepEqual(Object.values(INCIDENT_STATUSES), ['Nueva', 'Pendiente', 'En proceso', 'Atendida', 'Resuelta', 'Cerrada']);
  });

  await test('T-001.2: Validador de DTO rechaza campos obligatorios faltantes o vacíos', () => {
    const res1 = validateCreateIncidentInput({});
    assert.equal(res1.isValid, false);
    assert.ok(res1.errors.length >= 3);

    const res2 = validateCreateIncidentInput({ tipo: 'ab', descripcion: '123', zona_afectada: '1' });
    assert.equal(res2.isValid, false);

    const resValid = validateCreateIncidentInput({
      tipo: 'Fuga de agua',
      descripcion: 'Fuga importante en la banqueta principal',
      zona_afectada: 'Sector Norte'
    });
    assert.equal(resValid.isValid, true);
    assert.equal(resValid.cleanData.tipo, 'Fuga de agua');
  });

  await test('T-001.3: Endpoint POST /api/incidents crea incidencia con estado inicial "Nueva"', async () => {
    const req = {
      body: {
        tipo: 'Fuga menor',
        descripcion: 'Goteo en la válvula del contador',
        zona_afectada: 'Sector Centro'
      },
      user: regularUserA
    };
    const res = createMockRes();
    await createIncident(req, res);

    assert.equal(res.statusCode, 201);
    assert.ok(res.body.incident);
    assert.equal(res.body.incident.estado, 'Nueva', 'Toda nueva incidencia debe tener estado inicial "Nueva"');
    assert.equal(res.body.incident.usuario_id, 10);
    assert.ok(res.body.incident.prioridad);
    assert.ok(res.body.incident.prioridad_peso >= 1 && res.body.incident.prioridad_peso <= 4);
  });

  // --------------------------------------------------------------------------
  // T-002: Servicio de priorización automática
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-002: Servicio de Priorización Automática ---');

  await test('T-002.1: calculatePriority asocia cada incidencia a un único nivel de 4', async () => {
    const res = await calculatePriority({
      tipo: 'Baja presión',
      zona_afectada: 'Sector Sur',
      descripcion: 'Presión baja en las tardes'
    });

    assert.ok(['Crítica', 'Alta', 'Media', 'Baja'].includes(res.prioridad));
    assert.equal(res.prioridad_peso, INCIDENT_PRIORITY_WEIGHTS[res.prioridad]);
    assert.ok(typeof res.score === 'number');
    assert.ok(res.factores);
  });

  await test('T-002.2: Incidencias con características distintas reciben prioridades distintas', async () => {
    // 1. Caso Crítico: Fuga mayor / rotura matriz en todo el cantón / hospital
    const critico = await calculatePriority({
      tipo: 'Fuga Mayor Tubería Rota',
      zona_afectada: 'Todo el cantón',
      descripcion: 'Rotura de tubería matriz frente al hospital'
    });
    assert.equal(critico.prioridad, 'Crítica', 'Fuga mayor en todo el cantón debe ser Crítica');
    assert.equal(critico.prioridad_peso, 1);

    // 2. Caso Alta: Calidad de agua / agua turbia en sector residencial
    const alta = await calculatePriority({
      tipo: 'Agua turbia',
      zona_afectada: 'Sector Norte',
      descripcion: 'El agua sale amarillenta con sedimentos'
    });
    assert.equal(alta.prioridad, 'Alta', 'Agua turbia en sector residencial debe ser Alta');
    assert.equal(alta.prioridad_peso, 2);

    // 3. Caso Media: Presión baja en pasaje puntual
    const media = await calculatePriority({
      tipo: 'Presión baja',
      zona_afectada: 'Sector Sur',
      descripcion: 'La presión disminuyó levemente'
    });
    assert.equal(media.prioridad, 'Media', 'Presión baja en zona puntual debe ser Media');
    assert.equal(media.prioridad_peso, 3);

    // 4. Caso Baja: Consulta administrativa de facturación
    const baja = await calculatePriority({
      tipo: 'Consulta de facturación',
      zona_afectada: 'General',
      descripcion: 'Duda con respecto al cargo mensual'
    });
    assert.equal(baja.prioridad, 'Baja', 'Consulta administrativa debe ser Baja');
    assert.equal(baja.prioridad_peso, 4);

    // Verificar que no reciben la misma prioridad
    assert.notEqual(critico.prioridad, alta.prioridad);
    assert.notEqual(alta.prioridad, media.prioridad);
    assert.notEqual(media.prioridad, baja.prioridad);
  });

  await test('T-002.3: La recurrencia de reportes en la misma zona eleva el puntaje de priorización', async () => {
    const mockModelConReincidencia = {
      countSimilarReports: async () => 5
    };

    const conReincidencia = await calculatePriority(
      { tipo: 'Agua turbia', zona_afectada: 'Sector Este', descripcion: 'Sedimentos' },
      mockModelConReincidencia
    );

    const mockModelSinReincidencia = {
      countSimilarReports: async () => 0
    };

    const sinReincidencia = await calculatePriority(
      { tipo: 'Agua turbia', zona_afectada: 'Sector Este', descripcion: 'Sedimentos' },
      mockModelSinReincidencia
    );

    assert.ok(conReincidencia.score > sinReincidencia.score, 'El puntaje debe aumentar con múltiples reportes similares');
    assert.equal(conReincidencia.factores.puntos_frecuencia, 25);
  });

  // --------------------------------------------------------------------------
  // T-003: Endpoints de consulta y ordenamiento por prioridad
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-003: Endpoints de Consulta y Ordenamiento ---');

  // Insertar un conjunto controlado de incidencias con diferentes prioridades
  resetInMemoryIncidents();
  try {
    await query('DELETE FROM resoluciones; DELETE FROM incidencias;');
  } catch (e) {
    // ignorar si no hay conexión a BD física
  }

  const incBaja = await IncidentModel.create({
    tipo: 'Consulta administrativa',
    descripcion: 'Consulta de recibo',
    zona_afectada: 'General',
    usuario_id: 10,
    prioridad: 'Baja',
    prioridad_peso: 4
  });

  const incAlta = await IncidentModel.create({
    tipo: 'Agua turbia',
    descripcion: 'Agua amarillenta',
    zona_afectada: 'Sector Norte',
    usuario_id: 20,
    prioridad: 'Alta',
    prioridad_peso: 2
  });

  const incCritica = await IncidentModel.create({
    tipo: 'Tubería rota',
    descripcion: 'Fuga mayor matriz',
    zona_afectada: 'Todo el cantón',
    usuario_id: 10,
    prioridad: 'Crítica',
    prioridad_peso: 1
  });

  await test('T-003.1: GET /api/incidents ordena por peso de prioridad ASC (Crítica -> Alta -> Baja)', async () => {
    const req = { query: {}, user: adminUser };
    const res = createMockRes();
    await getIncidents(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.total, 3);
    const lista = res.body.incidents;

    // Verificar orden estricto de prioridades (1, luego 2, luego 4)
    assert.equal(lista[0].prioridad, 'Crítica');
    assert.equal(lista[0].prioridad_peso, 1);
    assert.equal(lista[1].prioridad, 'Alta');
    assert.equal(lista[1].prioridad_peso, 2);
    assert.equal(lista[2].prioridad, 'Baja');
    assert.equal(lista[2].prioridad_peso, 4);

    // Verificar que incluye prioridad y estado para la consola de administración
    assert.ok(lista[0].prioridad);
    assert.ok(lista[0].estado);
  });

  await test('T-003.2: PATCH /api/incidents/:id/priority reasigna prioridad y actualiza orden de consultas', async () => {
    // Reasignar la incidencia Baja a Crítica
    const req = {
      params: { id: incBaja.id_incidencia },
      body: { prioridad: 'Crítica' },
      user: adminUser
    };
    const res = createMockRes();
    await updateIncidentPriority(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.incident.prioridad, 'Crítica');
    assert.equal(res.body.incident.prioridad_peso, 1);

    // Al consultar nuevamente, ahora debe estar en el primer grupo
    const reqGet = { query: {}, user: adminUser };
    const resGet = createMockRes();
    await getIncidents(reqGet, resGet);

    assert.equal(resGet.body.incidents[0].prioridad, 'Crítica');
    assert.equal(resGet.body.incidents[1].prioridad, 'Crítica');
  });

  await test('T-003.3: GET /api/incidents/:id devuelve detalle manteniendo inmutabilidad del reporte', async () => {
    const req = { params: { id: incAlta.id_incidencia }, user: adminUser };
    const res = createMockRes();
    await getIncidentById(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.incident.tipo, 'Agua turbia');
    assert.equal(res.body.incident.zona_afectada, 'Sector Norte');
    assert.equal(res.body.incident.descripcion, 'Agua amarillenta');
    assert.ok(res.body.incident.fecha_hora_reporte);
  });

  // --------------------------------------------------------------------------
  // T-004: Gestión de estados de la incidencia
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-004: Gestión de Estados y Transiciones ---');

  await test('T-004.1: Validación de transiciones válidas: Nueva → Pendiente → En proceso → Atendida → Cerrada', async () => {
    // Transición 1: Nueva -> Pendiente
    assert.equal(validateStatusTransition('Nueva', 'Pendiente').isValid, true);

    // Transición 2: Pendiente -> En proceso
    assert.equal(validateStatusTransition('Pendiente', 'En proceso').isValid, true);

    // Transición 3: En proceso -> Atendida
    assert.equal(validateStatusTransition('En proceso', 'Atendida').isValid, true);

    // Transición 4: Atendida -> Cerrada
    assert.equal(validateStatusTransition('Atendida', 'Cerrada').isValid, true);
  });

  await test('T-004.2: Validación rechaza transiciones inválidas o saltos de estado', async () => {
    // Salto inválido: Nueva -> Cerrada directo
    const salto = validateStatusTransition('Nueva', 'Cerrada');
    assert.equal(salto.isValid, false);
    assert.ok(salto.error.includes('Transición de estado no permitida'));

    // Retroceso desde Cerrada
    const cerrada = validateStatusTransition('Cerrada', 'Nueva');
    assert.equal(cerrada.isValid, false);

    // Mismo estado
    const mismo = validateStatusTransition('Nueva', 'Nueva');
    assert.equal(mismo.isValid, false);
  });

  await test('T-004.3: PATCH /api/incidents/:id/status actualiza el estado si la transición es permitida', async () => {
    // incCritica está en 'Nueva'
    const req = {
      params: { id: incCritica.id_incidencia },
      body: { estado: 'Pendiente' },
      user: adminUser
    };
    const res = createMockRes();
    await updateIncidentStatus(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.incident.estado, 'Pendiente');

    // Intentar salto prohibido a 'Cerrada'
    const reqInvalido = {
      params: { id: incCritica.id_incidencia },
      body: { estado: 'Cerrada' },
      user: adminUser
    };
    const resInvalido = createMockRes();
    await updateIncidentStatus(reqInvalido, resInvalido);

    assert.equal(resInvalido.statusCode, 400);
    assert.equal(resInvalido.body.code, 'INVALID_STATUS_TRANSITION');
  });

  await test('T-004.4: Listado con filtro de pendientes excluye incidencias Atendidas y Cerradas', async () => {
    // Llevar incCritica hasta 'Atendida'
    await IncidentModel.updateStatus(incCritica.id_incidencia, 'En proceso');
    await IncidentModel.updateStatus(incCritica.id_incidencia, 'Atendida');

    // Llevar incBaja a 'Cerrada'
    await IncidentModel.updateStatus(incBaja.id_incidencia, 'Pendiente');
    await IncidentModel.updateStatus(incBaja.id_incidencia, 'En proceso');
    await IncidentModel.updateStatus(incBaja.id_incidencia, 'Atendida');
    await IncidentModel.updateStatus(incBaja.id_incidencia, 'Cerrada');

    // Consulta con solo_pendientes=true
    const req = { query: { solo_pendientes: 'true' }, user: adminUser };
    const res = createMockRes();
    await getIncidents(req, res);

    assert.equal(res.statusCode, 200);
    // incCritica (Atendida) e incBaja (Cerrada) deben quedar excluidas
    const estados = res.body.incidents.map(i => i.estado);
    assert.ok(!estados.includes('Atendida'), 'Incidencias Atendidas deben quedar excluidas del listado de pendientes');
    assert.ok(!estados.includes('Cerrada'), 'Incidencias Cerradas deben quedar excluidas del listado de pendientes');
    // Solo incAlta (que sigue en Nueva) debe aparecer
    assert.equal(res.body.incidents.length, 1);
    assert.equal(res.body.incidents[0].id_incidencia, incAlta.id_incidencia);
  });

  // --------------------------------------------------------------------------
  // T-005: Seguridad y control de acceso
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS T-005: Seguridad y Control de Propietario ---');

  await test('T-005.1: Usuario regular solo recibe sus propias incidencias en GET /api/incidents', async () => {
    // Usuario A (id: 10) consulta
    const reqUserA = { query: {}, user: regularUserA };
    const resUserA = createMockRes();
    await getIncidents(reqUserA, resUserA);

    assert.equal(resUserA.statusCode, 200);
    // Solo incidencias de usuario 10
    resUserA.body.incidents.forEach(i => {
      assert.equal(i.usuario_id, 10, 'Usuario regular solo debe ver sus propios reportes');
    });

    // Usuario B (id: 20) consulta
    const reqUserB = { query: {}, user: regularUserB };
    const resUserB = createMockRes();
    await getIncidents(reqUserB, resUserB);

    assert.equal(resUserB.statusCode, 200);
    resUserB.body.incidents.forEach(i => {
      assert.equal(i.usuario_id, 20, 'Usuario B solo debe ver sus propios reportes');
    });
  });

  await test('T-005.2: Usuario regular no puede consultar detalle de incidencia ajena (403 Forbidden)', async () => {
    // incAlta pertenece a usuario 20; usuario 10 intenta consultarla
    const req = { params: { id: incAlta.id_incidencia }, user: regularUserA };
    const res = createMockRes();
    await getIncidentById(req, res);

    assert.equal(res.statusCode, 403);
    assert.equal(res.body.code, 'FORBIDDEN');
  });

  await test('T-005.3: Administrador puede consultar cualquier incidencia sin restricción de propietario', async () => {
    const req = { params: { id: incAlta.id_incidencia }, user: adminUser };
    const res = createMockRes();
    await getIncidentById(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.incident.id_incidencia, incAlta.id_incidencia);
  });

  console.log('\n========================================================');
  console.log(`🎉 TODAS LAS PRUEBAS HU-003 COMPLETADAS EXITOSAMENTE: ${passed}/${total} PASARON (100%)`);
  console.log('========================================================\n');
}

runTests().catch((err) => {
  console.error('\n💥 FALLO EN LA BATERÍA DE PRUEBAS:', err);
  process.exit(1);
});
