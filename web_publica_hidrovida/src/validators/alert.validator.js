import { CATALOGO_NIVELES_ALERTA, CATALOGO_ZONAS } from '../models/Alert.js';

/**
 * Validador de formato de fecha ISO 8601
 * Admite formatos estándar 'YYYY-MM-DD' o ISO completos 'YYYY-MM-DDTHH:mm:ss.sssZ'
 */
export const isValidISO8601Date = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return false;

  const isoRegex = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
  if (!isoRegex.test(dateStr)) return false;

  const dateObj = new Date(dateStr);
  if (isNaN(dateObj.getTime())) return false;

  // Verificación estricta de día de calendario si es YYYY-MM-DD
  const dateOnlyPart = dateStr.split('T')[0];
  const [year, month, day] = dateOnlyPart.split('-').map(Number);
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  return (
    checkDate.getUTCFullYear() === year &&
    checkDate.getUTCMonth() === month - 1 &&
    checkDate.getUTCDate() === day
  );
};

/**
 * Validador de formato de hora HH:mm (24 horas estricto, 00:00 a 23:59)
 */
export const isValidTimeHHmm = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return false;
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return timeRegex.test(timeStr.trim());
};

/**
 * Verifica si el tipo de alerta pertenece al catálogo oficial
 */
export const isValidAlertType = (tipo) => {
  if (!tipo || typeof tipo !== 'string') return false;
  const clean = tipo.trim().toLowerCase();
  return CATALOGO_NIVELES_ALERTA.some((cat) => cat.toLowerCase() === clean);
};

/**
 * Verifica si la zona afectada pertenece al catálogo oficial
 */
export const isValidAlertZone = (zona) => {
  if (!zona || typeof zona !== 'string') return false;
  const clean = zona.trim().toLowerCase();
  return CATALOGO_ZONAS.some((z) => z.toLowerCase() === clean);
};

/**
 * Valida un objeto de datos de alerta
 * @param {Object} input - Datos recibidos en el payload
 * @returns {{ isValid: boolean, errors: string[], cleanData: Object }}
 */
export const validateAlertInput = (input = {}) => {
  const errors = [];

  // Mapear tanto snake_case como nombres alternativos utilizados en el frontend
  const tipo_alerta = input.tipo_alerta || input.tipo;
  const zona_afectada = input.zona_afectada || input.zona;
  const titulo = input.titulo;
  const fecha_evento = input.fecha_evento || input.fecha;
  const hora_inicio = input.hora_inicio || input.hora;
  const motivo = input.motivo;
  const descripcion = input.descripcion || '';
  const visible_publico = input.visible_publico !== undefined ? Boolean(input.visible_publico) : true;
  const estado = input.estado || 'activa';

  // 1. Validación de campos obligatorios
  if (!tipo_alerta || String(tipo_alerta).trim() === '') {
    errors.push('El campo "tipo_alerta" es obligatorio.');
  }

  if (!zona_afectada || String(zona_afectada).trim() === '') {
    errors.push('El campo "zona_afectada" es obligatorio.');
  }

  if (!titulo || String(titulo).trim() === '') {
    errors.push('El campo "titulo" es obligatorio.');
  }

  if (!fecha_evento || String(fecha_evento).trim() === '') {
    errors.push('El campo "fecha_evento" es obligatorio.');
  }

  if (!hora_inicio || String(hora_inicio).trim() === '') {
    errors.push('El campo "hora_inicio" es obligatorio.');
  }

  if (!motivo || String(motivo).trim() === '') {
    errors.push('El campo "motivo" es obligatorio.');
  }

  // 2. Validación de Tipo de Alerta contra catálogo
  if (tipo_alerta && !isValidAlertType(tipo_alerta)) {
    errors.push(
      `El tipo de alerta "${tipo_alerta}" no es válido. Debe ser uno de: ${CATALOGO_NIVELES_ALERTA.join(', ')}.`
    );
  }

  // 3. Validación de Zona Afectada contra catálogo
  if (zona_afectada && !isValidAlertZone(zona_afectada)) {
    errors.push(
      `La zona "${zona_afectada}" no pertenece al catálogo de zonas autorizadas.`
    );
  }

  // 4. Validación de Fecha en formato ISO 8601
  if (fecha_evento && !isValidISO8601Date(fecha_evento)) {
    errors.push(
      'La fecha del evento debe tener un formato ISO 8601 válido (ej. "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm:ssZ").'
    );
  }

  // 5. Validación de Hora en formato HH:mm
  if (hora_inicio && !isValidTimeHHmm(hora_inicio)) {
    errors.push(
      'La hora de inicio debe tener formato HH:mm (ej. "14:30" o "08:00", entre 00:00 y 23:59).'
    );
  }

  // 6. Validación de estado si se envía
  if (estado && estado !== 'activa' && estado !== 'inactiva') {
    errors.push('El estado de la alerta solo puede ser "activa" o "inactiva".');
  }

  const cleanData = {
    tipo_alerta: tipo_alerta ? String(tipo_alerta).trim() : '',
    zona_afectada: zona_afectada ? String(zona_afectada).trim() : '',
    titulo: titulo ? String(titulo).trim() : '',
    fecha_evento: fecha_evento ? String(fecha_evento).split('T')[0] : '',
    hora_inicio: hora_inicio ? String(hora_inicio).trim() : '',
    motivo: motivo ? String(motivo).trim() : '',
    descripcion: descripcion ? String(descripcion).trim() : '',
    visible_publico,
    estado
  };

  return {
    isValid: errors.length === 0,
    errors,
    cleanData
  };
};

/**
 * Middleware Express para validación de alertas
 */
export const validateAlert = (req, res, next) => {
  const { isValid, errors, cleanData } = validateAlertInput(req.body);

  if (!isValid) {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      error: 'Error de validación en los datos de la alerta.',
      details: errors
    });
  }

  // Inyectar datos normalizados y limpios
  req.body = { ...req.body, ...cleanData };
  next();
};

export default {
  isValidISO8601Date,
  isValidTimeHHmm,
  isValidAlertType,
  isValidAlertZone,
  validateAlertInput,
  validateAlert
};
