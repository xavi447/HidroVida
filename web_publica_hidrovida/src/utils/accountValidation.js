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

// Expresión regular para el formato estándar con guiones (17 caracteres)
export const ACCOUNT_FORMAT_REGEX = /^\d{4}-\d{6}-\d{3}-\d{1}$/;

/**
 * Cuentas válidas de respaldo (mock) para pruebas en caso de que el backend esté offline
 */
const MOCK_VALID_ACCOUNTS = [
  '1234-567890-123-4',
  '0000-000000-000-0',
  '9876-543210-987-6',
  '1111-222222-333-4'
];

/**
 * Verifica si un número de cuenta existe y está disponible para registro.
 * Primero pre-valida el formato localmente y luego consulta el endpoint del backend /api/auth/validate-account.
 * Si el backend no responde, recurre a cuentas mock para no bloquear el desarrollo.
 * 
 * @param {string} accountNumber - Número de cuenta ingresado
 * @returns {Promise<{ isValidFormat: boolean, exists: boolean, message: string, code?: string }>}
 */
export const checkAccountExists = async (accountNumber) => {
  if (!accountNumber) {
    return {
      isValidFormat: false,
      exists: false,
      message: 'El número de cuenta es obligatorio.'
    };
  }

  // 1. Validar el formato del número de cuenta
  const formatValidation = validateAccountFormat(accountNumber);
  if (!formatValidation.isValid) {
    return {
      isValidFormat: false,
      exists: false,
      code: formatValidation.code,
      message: formatValidation.message
    };
  }

  // 2. Consultar el endpoint de validación en el backend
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
        message: data.message || 'Este numero de cuenta no existe, Verifica los datos ingresados.'
      };
    }
  } catch (error) {
    console.warn('Backend no disponible, usando validación local de respaldo:', error);
    // Modo fallback con cuentas de prueba si no hay conexión con el backend
    const normalizedInput = normalizeAccount(accountNumber);
    const existsInMock = MOCK_VALID_ACCOUNTS.some(
      (acc) => normalizeAccount(acc) === normalizedInput || acc === accountNumber
    );

    if (existsInMock) {
      return {
        isValidFormat: true,
        exists: true,
        message: 'Cuenta válida y disponible.'
      };
    }

    return {
      isValidFormat: true,
      exists: false,
      message: 'Este numero de cuenta no existe, Verifica los datos ingresados.'
    };
  }
};

export default {
  normalizeAccount,
  validateAccountFormat,
  checkAccountExists,
  ACCOUNT_REGEX,
  ACCOUNT_FORMAT_REGEX
};
