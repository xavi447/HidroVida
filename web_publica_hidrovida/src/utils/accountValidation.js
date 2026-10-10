/**
 * Módulo de Validación y Normalización de Números de Cuenta
 * Soporta formato antiguo (6 a 10 dígitos) y formato nuevo (14 dígitos, 0000-000000-000-0)
 */
/**
 * Normaliza un número de cuenta:
 * - Aplica trim()
 * - Elimina espacios, guiones y otros separadores
 * - Verifica que solo queden dígitos conservando ceros a la izquierda
 * 
 * @param {string} accountStr 
 * @returns {string} Cadena normalizada que contiene solo dígitos, o '' si es inválida
 */
export const normalizeAccount = (accountStr) => {
  if (accountStr === null || accountStr === undefined) return '';
  const str = String(accountStr).trim();
  if (!str) return '';

  // Eliminar espacios, guiones y guiones bajos
  const clean = str.replace(/[\s\-_]/g, '');

  // Verificar que contenga exclusivamente dígitos (conserva ceros a la izquierda)
  if (!/^\d+$/.test(clean)) {
    return '';
  }

  return clean;
};

/**
 * Expresiones regulares para pre-validación de formatos:
 * - Formato nuevo (14 dígitos normalizados o con máscara XXXX-XXXXXX-XXX-X)
 * - Formato antiguo (6 a 10 dígitos normalizados o con guiones opcionales)
 */
export const ACCOUNT_REGEX = {
  // Formato nuevo con guiones exactos: 0000-000000-000-0
  NUEVA_FORMATTED: /^\d{4}-\d{6}-\d{3}-\d{1}$/,
  // Formato nuevo solo dígitos: 14 dígitos
  NUEVA_RAW: /^\d{14}$/,
  // Formato antiguo: 6 a 10 dígitos
  ANTIGUA_RAW: /^\d{6,10}$/
};

/**
 * Pre-valida la estructura y formato de un número de cuenta
 * 
 * @param {string} accountStr 
 * @returns {{ isValid: boolean, normalized: string, tipo_formato: 'antigua'|'nueva'|null, code: string, message: string }}
 */
export const validateAccountFormat = (accountStr) => {
  if (!accountStr || typeof accountStr !== 'string' && typeof accountStr !== 'number') {
    return {
      isValid: false,
      normalized: '',
      tipo_formato: null,
      code: 'INVALID_FORMAT',
      message: 'El número de cuenta es obligatorio y debe ser una cadena válida.'
    };
  }

  const normalized = normalizeAccount(accountStr);

  if (!normalized) {
    return {
      isValid: false,
      normalized: '',
      tipo_formato: null,
      code: 'INVALID_FORMAT',
      message: 'El número de cuenta contiene caracteres inválidos. Solo se permiten números y guiones.'
    };
  }

  // Pre-validación de formato nuevo (14 dígitos)
  if (normalized.length === 14 && ACCOUNT_REGEX.NUEVA_RAW.test(normalized)) {
    return {
      isValid: true,
      normalized,
      tipo_formato: 'nueva',
      code: 'VALID_FORMAT',
      message: 'Formato de cuenta nuevo válido.'
    };
  }

  // Pre-validación de formato antiguo (6 a 10 dígitos)
  if (normalized.length >= 6 && normalized.length <= 10 && ACCOUNT_REGEX.ANTIGUA_RAW.test(normalized)) {
    return {
      isValid: true,
      normalized,
      tipo_formato: 'antigua',
      code: 'VALID_FORMAT',
      message: 'Formato de cuenta antiguo válido.'
    };
  }

  // Si no coincide con ninguno de los dos rangos
  return {
    isValid: false,
    normalized,
    tipo_formato: null,
    code: 'INVALID_FORMAT',
    message: 'El número de cuenta no cumple con la longitud ni el formato requerido (6-10 dígitos para cuentas antiguas, 14 dígitos para cuentas nuevas).'
  };
};

/**
 * Simula la validación en base de datos para verificar si la cuenta existe.
 * 
 * @param {string} accountStr 
 * @returns {Promise<boolean>} True si existe, False si no existe
 */
export const checkAccountExists = async (accountStr) => {
  // Simulando llamada a API
  await new Promise(resolve => setTimeout(resolve, 800));
  const clean = accountStr.replace(/[\s\-_]/g, '');
  
  // Condición de prueba: la cuenta '12345678901234' devolverá falso (no existe)
  if (clean === '12345678901234') {
    return false;
  }
  return true; // Asumimos que las demás existen para pruebas
};

export default {
  normalizeAccount,
  validateAccountFormat,
  checkAccountExists,
  ACCOUNT_REGEX
};
