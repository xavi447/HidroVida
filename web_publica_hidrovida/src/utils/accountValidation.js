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
 * Verifica si un número de cuenta existe y está disponible para registro.
 * Primero valida el formato localmente; luego consulta el backend.
 * Retorna { isValidFormat, exists, message, code } — compatibe con Register.jsx.
 *
 * @param {string} accountNumber
 * @returns {Promise<{ isValidFormat: boolean, exists: boolean, message: string, code?: string }>}
 */
export const checkAccountExists = async (accountNumber) => {
  if (!accountNumber) {
    return { isValidFormat: false, exists: false, message: 'El número de cuenta es obligatorio.' };
  }

  // 1. Validar formato primero
  const formatValidation = validateAccountFormat(accountNumber);
  if (!formatValidation.isValid) {
    return {
      isValidFormat: false,
      exists: false,
      code: formatValidation.code,
      message: formatValidation.message
    };
  }

  // 2. Consultar el backend
  try {
    const response = await fetch('/api/auth/validate-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numeroCuenta: accountNumber })
    });

    const data = await response.json();

    if (response.ok) {
      return {
        isValidFormat: true,
        exists: true,
        code: data.code,
        message: data.message || 'Cuenta válida y disponible para registro.'
      };
    } else {
      return {
        isValidFormat: true,
        exists: false,
        code: data.code,
        message: data.message || 'Este número de cuenta no existe. Verifica los datos ingresados.'
      };
    }
  } catch (error) {
    console.warn('Backend no disponible, validando solo formato:', error.message);
    // Fallback: si el backend no responde, aceptar si el formato es válido
    return {
      isValidFormat: true,
      exists: true,
      message: 'Cuenta con formato válido (servidor no disponible).'
    };
  }
};

export default {
  normalizeAccount,
  validateAccountFormat,
  checkAccountExists,
  ACCOUNT_REGEX
};