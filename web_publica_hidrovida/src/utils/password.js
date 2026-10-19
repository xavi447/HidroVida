import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Genera un hash seguro para la contraseña usando bcrypt con salt
 * @param {string} plainPassword 
 * @returns {Promise<string>} Contraseña hasheada
 */
export const hashPassword = async (plainPassword) => {
  if (!plainPassword) {
    throw new Error('La contraseña es requerida para generar el hash');
  }
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
};

/**
 * Compara una contraseña en texto plano contra su hash almacenado
 * @param {string} plainPassword 
 * @param {string} hashedPassword 
 * @returns {Promise<boolean>}
 */
export const comparePassword = async (plainPassword, hashedPassword) => {
  if (!plainPassword || !hashedPassword) {
    return false;
  }
  return await bcrypt.compare(plainPassword, hashedPassword);
};

/**
 * Valida que la contraseña cumpla con los requisitos mínimos de seguridad:
 * - Mínimo 8 caracteres
 * - Al menos una letra mayúscula
 * - Al menos una letra minúscula
 * - Al menos un número
 * - Al menos un carácter especial
 * @param {string} password 
 * @returns {{ isValid: boolean, message?: string }}
 */
export const validatePasswordStrength = (password) => {
  if (!password || typeof password !== 'string') {
    return { isValid: false, message: 'La contraseña es requerida.' };
  }

  if (password.length < 8) {
    return { isValid: false, message: 'La contraseña debe tener al menos 8 caracteres.' };
  }

  if (!/[A-Z]/.test(password)) {
    return { isValid: false, message: 'La contraseña debe contener al menos una letra mayúscula.' };
  }

  if (!/[a-z]/.test(password)) {
    return { isValid: false, message: 'La contraseña debe contener al menos una letra minúscula.' };
  }

  if (!/[0-9]/.test(password)) {
    return { isValid: false, message: 'La contraseña debe contener al menos un número.' };
  }

  if (!/[^a-zA-Z0-9]/.test(password)) {
    return { isValid: false, message: 'La contraseña debe contener al menos un carácter especial (ej: @, #, $, !).' };
  }

  return { isValid: true };
};

export default {
  hashPassword,
  comparePassword,
  validatePasswordStrength
};
