/**
 * T-002: Validador de datos para generación de recibos (receipt.validator.js)
 * Sigue el mismo patrón que alert.validator.js.
 */
import { AccountModel } from '../models/Account.js';

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Valida el formato de periodo YYYY-MM
 */
export const isValidPeriod = (periodo) => {
  if (!periodo || typeof periodo !== 'string') return false;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo.trim());
};

/**
 * Valida que un valor sea numérico y >= 0
 */
export const isNonNegativeNumber = (value) => {
  const n = Number(value);
  return !isNaN(n) && isFinite(n) && n >= 0;
};

// ── Validador principal ──────────────────────────────────────────────────────

/**
 * T-002: Valida los datos de entrada para la generación de un recibo.
 *
 * @param {object} input - Body del request
 * @returns {{ isValid: boolean, errors: string[], cleanData: object }}
 */
export const validateReceiptInput = (input = {}) => {
  const errors = [];

  const numero_cuenta    = input.numero_cuenta    || input.numeroCuenta    || '';
  const periodo          = input.periodo          || '';
  const lectura_anterior = input.lectura_anterior ?? input.lecturaAnterior ?? null;
  const lectura_actual   = input.lectura_actual   ?? input.lecturaActual   ?? null;

  // 1. Número de cuenta obligatorio
  if (!numero_cuenta || String(numero_cuenta).trim() === '') {
    errors.push('El campo "numero_cuenta" es obligatorio.');
  }

  // 2. Período obligatorio y formato YYYY-MM
  if (!periodo || String(periodo).trim() === '') {
    errors.push('El campo "periodo" es obligatorio (formato YYYY-MM).');
  } else if (!isValidPeriod(periodo)) {
    errors.push(`El período "${periodo}" no es válido. Debe tener el formato YYYY-MM (ej. "2026-10").`);
  }

  // 3. Lecturas: obligatorias y numéricas no negativas
  if (lectura_anterior === null || lectura_anterior === '') {
    errors.push('El campo "lectura_anterior" es obligatorio.');
  } else if (!isNonNegativeNumber(lectura_anterior)) {
    errors.push('La "lectura_anterior" debe ser un número no negativo.');
  }

  if (lectura_actual === null || lectura_actual === '') {
    errors.push('El campo "lectura_actual" es obligatorio.');
  } else if (!isNonNegativeNumber(lectura_actual)) {
    errors.push('La "lectura_actual" debe ser un número no negativo.');
  }

  // 4. lectura_actual >= lectura_anterior
  if (
    errors.length === 0 &&
    Number(lectura_actual) < Number(lectura_anterior)
  ) {
    errors.push(
      'La "lectura_actual" no puede ser menor que la "lectura_anterior".'
    );
  }

  const cleanData = {
    numero_cuenta:    String(numero_cuenta).trim(),
    periodo:          String(periodo).trim(),
    lectura_anterior: Number(lectura_anterior),
    lectura_actual:   Number(lectura_actual)
  };

  return {
    isValid:   errors.length === 0,
    errors,
    cleanData
  };
};

// ── Middleware Express ────────────────────────────────────────────────────────

/**
 * T-002: Middleware de validación de datos del recibo.
 * Inyecta cleanData en req.body y verifica que la cuenta exista en BD (404).
 */
export const validateReceipt = async (req, res, next) => {
  const { isValid, errors, cleanData } = validateReceiptInput(req.body);

  if (!isValid) {
    return res.status(400).json({
      code:    'VALIDATION_ERROR',
      error:   'Error de validación en los datos del recibo.',
      details: errors
    });
  }

  // T-002: Verificar existencia de la cuenta en BD
  try {
    const account = await AccountModel.findByNumber(cleanData.numero_cuenta);
    if (!account) {
      return res.status(404).json({
        code:  'ACCOUNT_NOT_FOUND',
        error: `La cuenta "${cleanData.numero_cuenta}" no existe en el sistema.`
      });
    }
    // Adjuntar cuenta al request para no volver a consultar en el controller
    req.account = account;
  } catch (dbErr) {
    console.error('Error verificando cuenta en validateReceipt:', dbErr.message);
    return res.status(500).json({
      code:  'DB_ERROR',
      error: 'Error al verificar la existencia de la cuenta.'
    });
  }

  req.body = { ...req.body, ...cleanData };
  next();
};

export default {
  isValidPeriod,
  isNonNegativeNumber,
  validateReceiptInput,
  validateReceipt
};
