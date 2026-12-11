import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { RECEIPT_STATES, formatReceiptDTO } from '../src/models/Receipt.js';
import { 
  isValidPeriod, 
  isNonNegativeNumber, 
  validateReceiptInput 
} from '../src/validators/receipt.validator.js';
import { calculateReceipt, toDecimal } from '../src/services/billing.service.js';

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_temporal_hidrovida';

// Tokens para pruebas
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

async function runTests() {
  console.log('🧪 ========================================================');
  console.log('🧪 PRUEBAS: MÓDULO DE FACTURACIÓN Y RECIBOS');
  console.log('🧪 PRUEBAS UNITARIAS Y REGLAS DE NEGOCIO');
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
  // Validaciones de formato
  // --------------------------------------------------------------------------
  console.log('--- PRUEBAS: Validaciones de Periodo y Medición ---');

  await test('Validación de formato de periodo YYYY-MM estricto', () => {
    assert.equal(isValidPeriod('2026-10'), true);
    assert.equal(isValidPeriod('2026-01'), true);
    assert.equal(isValidPeriod('2026-12'), true);
    assert.equal(isValidPeriod('2026-13'), false); // Mes inexistente
    assert.equal(isValidPeriod('10-2026'), false);
    assert.equal(isValidPeriod('2026/10'), false);
    assert.equal(isValidPeriod(''), false);
  });

  await test('Validación de números no negativos para lecturas', () => {
    assert.equal(isNonNegativeNumber(150), true);
    assert.equal(isNonNegativeNumber('150.50'), true);
    assert.equal(isNonNegativeNumber(0), true);
    assert.equal(isNonNegativeNumber(-5), false);
    assert.equal(isNonNegativeNumber('abc'), false);
  });

  // --------------------------------------------------------------------------
  // Regla de Negocio: Lectura actual menor o igual permitida (consumo mínimo 0)
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS: Reglas de Negocio de Lecturas ---');

  await test('Regla de Negocio: Permite lectura actual menor o igual (consumo mínimo 0)', () => {
    const inputMenor = {
      numero_cuenta: '1234-567890-123-4',
      periodo: '2026-10',
      lectura_anterior: 150,
      lectura_actual: 120
    };

    const result = validateReceiptInput(inputMenor);
    assert.equal(result.isValid, true);
    assert.equal(result.cleanData.lectura_anterior, 150);
    assert.equal(result.cleanData.lectura_actual, 120);
  });

  await test('Validación de entrada completa y limpia (cleanData)', () => {
    const validInput = {
      numero_cuenta: '  1234-567890-123-4  ',
      periodo: '2026-10',
      lectura_anterior: '100.5',
      lectura_actual: '145.8'
    };

    const result = validateReceiptInput(validInput);
    assert.equal(result.isValid, true);
    assert.equal(result.cleanData.numero_cuenta, '1234-567890-123-4');
    assert.equal(result.cleanData.lectura_anterior, 100.5);
    assert.equal(result.cleanData.lectura_actual, 145.8);
  });

  // --------------------------------------------------------------------------
  // Regla de Negocio: Cálculo Matemático y Tarifario
  // --------------------------------------------------------------------------
  console.log('\n--- PRUEBAS: Cálculo de Consumo y Tarifa Fija ---');

  await test('Cálculo de facturación con tarifa inyectada (Consumo, Cuota Base, Total)', async () => {
    const mockTarifa = {
      id_tarifa: 1,
      cuota_base: '5.00',
      precio_m3: '0.3500',
      activa: true
    };

    const billing = await calculateReceipt({
      lectura_anterior: 100,
      lectura_actual: 150,
      tarifa: mockTarifa
    });

    // Consumo = 150 - 100 = 50 m³
    assert.equal(billing.consumo, '50.00');
    // Cuota base = 5.00
    assert.equal(billing.cuota_base, '5.00');
    // Costo consumo = 50 * 0.35 = 17.50
    assert.equal(billing.costo_consumo, '17.50');
    // Total = 5.00 + 17.50 = 22.50
    assert.equal(billing.total, '22.50');
    assert.equal(billing.id_tarifa, 1);
  });

  await test('Regla de Coherencia: Lectura menor o igual cobra solo cuota base y nunca supera a una lectura mayor', async () => {
    const mockTarifa = {
      id_tarifa: 1,
      cuota_base: '4.50',
      precio_m3: '1.50',
      activa: true
    };

    // Caso A: Lectura anterior = 10, lectura actual = 15 (consumo = 5 m³)
    const billMayor = await calculateReceipt({
      lectura_anterior: 10,
      lectura_actual: 15,
      tarifa: mockTarifa
    });
    assert.equal(billMayor.consumo, '5.00');
    assert.equal(billMayor.total, '12.00'); // 4.50 + 5 * 1.50 = 12.00

    // Caso B: Lectura anterior = 10, lectura actual = 10 (sin consumo de agua)
    const billIgual = await calculateReceipt({
      lectura_anterior: 10,
      lectura_actual: 10,
      tarifa: mockTarifa
    });
    assert.equal(billIgual.consumo, '0.00');
    assert.equal(billIgual.total, '4.50'); // Solo cuota base fija

    // Caso C: Lectura anterior = 10, lectura actual = 8 (lectura menor a la anterior)
    const billMenor = await calculateReceipt({
      lectura_anterior: 10,
      lectura_actual: 8,
      tarifa: mockTarifa
    });
    assert.equal(billMenor.consumo, '0.00');
    assert.equal(billMenor.total, '4.50'); // Solo cuota base fija, nunca más caro que el caso A

    // Monotonía: la lectura menor (8 o 10) NUNCA debe costar más que la lectura mayor (15)
    assert.ok(Number(billMenor.total) <= Number(billMayor.total));
    assert.ok(Number(billIgual.total) <= Number(billMayor.total));
  });

  await test('DTO de Recibo enmascara/formatea adecuadamente', () => {
    const rawReceipt = {
      id_recibo: 42,
      cuenta_id: 5,
      numero_cuenta: '1234-567890-123-4',
      periodo: '2026-10',
      lectura_anterior: '100.00',
      lectura_actual: '150.00',
      consumo: '50.00',
      cuota_base: '5.00',
      costo_consumo: '17.50',
      total: '22.50',
      estado: RECEIPT_STATES.PENDIENTE,
      fecha_emision: new Date().toISOString()
    };

    const dto = formatReceiptDTO(rawReceipt);
    assert.equal(dto.id, 42);
    assert.equal(dto.numero_cuenta, '1234-567890-123-4');
    assert.equal(dto.estado, 'Pendiente');
    assert.equal(dto.total, 22.5);
  });

  console.log(`\n🎉 TOTAL PRUEBAS RECIBOS: ${passed}/${total} COMPLETADAS CON ÉXITO.\n`);
}

runTests().catch(err => {
  console.error('Batería de pruebas falló:', err);
  process.exit(1);
});
