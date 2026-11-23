import assert from 'node:assert/strict';
import { generateReceiptHtml } from '../src/utils/receiptPrinter.js';

console.log('🧪 ========================================================');
console.log('🧪 VERIFICACIÓN DE SEGURIDAD Y VULNERABILIDADES RESUELTAS');
console.log('🧪 ========================================================\n');

// 1. Prueba de Sanitización XSS en receiptPrinter.js (CWE-79 / CWE-80)
console.log('--- 1. Verificación de Protección XSS en Recibos ---');

const maliciousPayload = {
  id_recibo: 101,
  titular: '<script>alert("XSS")</script>Juan <img src=x onerror=alert(1)>',
  cuenta: '"><svg onload=alert(document.cookie)>',
  periodo: '<b>2026-10</b>',
  estado: 'Pendiente"><script>fetch("http://attacker.com")</script>'
};

const generatedHtml = generateReceiptHtml(maliciousPayload);

// Verificar que ningún tag script o inyección HTML cruda exista en el HTML generado
assert.ok(!generatedHtml.includes('<script>'), 'El HTML no debe contener tags <script>');
assert.ok(!generatedHtml.includes('</script>'), 'El HTML no debe contener tags </script>');
assert.ok(!generatedHtml.includes('<img src=x'), 'El HTML no debe contener tags <img> inyectados');
assert.ok(!generatedHtml.includes('<svg onload='), 'El HTML no debe contener eventos inyectados');
assert.ok(!generatedHtml.includes('<b>2026-10</b>'), 'El HTML no debe interpretar tags html en el período');

// Verificar que los caracteres están correctamente escapados
assert.ok(generatedHtml.includes('&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;'), 'Los scripts deben estar escapados como entidades');
assert.ok(generatedHtml.includes('&amp;lt;script&amp;gt;') || generatedHtml.includes('&lt;img src=x'), 'Imágenes inyectadas deben estar escapadas');
console.log('✅ [PASS] Sanitización XSS comprobada: Todo input malicioso se neutraliza.');

// 2. Verificación de manejo seguro de identificadores y sin escape
console.log('\n--- 2. Verificación de Identificadores y Campos Numéricos ---');
const normalPayload = {
  id_recibo: 55,
  titular: 'María López',
  numero_cuenta: '0000-000001-000-0',
  periodo: '2026-10',
  lectura_anterior: 10.5,
  lectura_actual: 25.0,
  estado: 'Pendiente'
};

const cleanHtml = generateReceiptHtml(normalPayload);
assert.ok(cleanHtml.includes('María López'), 'Debe incluir el nombre sanitizado');
assert.ok(cleanHtml.includes('HVR-55'), 'Debe incluir el número de factura');
console.log('✅ [PASS] Renderizado normal de recibos funciona correctamente.');

console.log('\n========================================================');
console.log('🎉 TODAS LAS VERIFICACIONES DE SEGURIDAD PASARON (100%)');
console.log('========================================================\n');
