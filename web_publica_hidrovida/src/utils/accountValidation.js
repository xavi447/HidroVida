// Módulo de utilidades para validación de números de cuenta de HidroVida

/**
 * Expresión regular para el formato de cuenta de HidroVida
 * Formato esperado: 0000-000000-000-0 (4 dígitos, guión, 6 dígitos, guión, 3 dígitos, guión, 1 dígito)
 * Total de caracteres: 17
 */
export const ACCOUNT_FORMAT_REGEX = /^\d{4}-\d{6}-\d{3}-\d{1}$/;

/**
 * Mock de base de datos de cuentas registradas y válidas en el sistema de HidroVida.
 * En un entorno de producción, esto sería reemplazado por una llamada a la API (fetch/axios) 
 * hacia el backend para verificar contra la base de datos real.
 */
const MOCK_VALID_ACCOUNTS = [
  '1234-567890-123-4',
  '0000-000000-000-0', // Cuenta de prueba genérica
  '9876-543210-987-6',
  '1111-222222-333-4'
];

/**
 * Verifica si un número de cuenta existe en el registro del sistema.
 * @param {string} accountNumber - El número de cuenta ingresado por el usuario.
 * @returns {Promise<{ isValidFormat: boolean, exists: boolean, message: string }>} 
 * Retorna un objeto estructurando el resultado de la validación.
 */
export const checkAccountExists = async (accountNumber) => {
  // 1. Validar si el formato es correcto primero
  const isValidFormat = ACCOUNT_FORMAT_REGEX.test(accountNumber);
  
  if (!isValidFormat) {
    return {
      isValidFormat: false,
      exists: false,
      message: 'El número de cuenta no tiene el formato correcto (ej. 0000-000000-000-0).'
    };
  }

  // 2. Simular un retardo de red (petión asíncrona al backend)
  await new Promise(resolve => setTimeout(resolve, 600));

  // 3. Validar si existe en la base de datos (mock en este caso)
  const exists = MOCK_VALID_ACCOUNTS.includes(accountNumber);

  if (!exists) {
    return {
      isValidFormat: true,
      exists: false,
      message: 'Este número de cuenta no existe. Verifica los datos ingresados.'
    };
  }

  // Si pasa todas las validaciones
  return {
    isValidFormat: true,
    exists: true,
    message: 'Cuenta válida y existente.'
  };
};
