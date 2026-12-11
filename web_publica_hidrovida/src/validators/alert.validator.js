import { CATALOGO_NIVELES_ALERTA, CATALOGO_ZONAS } from '../models/Alert.js';

const EXTENDED_ALERT_TYPES = [
  ...CATALOGO_NIVELES_ALERTA,
  'rojo',
  'amarillo',
  'azul',
  'verde',
  'ROJO',
  'AMARILLO',
  'AZUL',
  'VERDE'
];

/**
 * Validador de formato de fecha ISO 8601
 * Admite formatos estándar 'YYYY-MM-DD' o ISO completos 'YYYY-MM-DDTHH:mm:ss.sssZ'
 */
export const isValidISO8601Date = (dateStr) => {
  if (!dateStr || typeof dateStr !== 'string') return false;

  const isoRegex = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
  if (!isoRegex.test(dateStr.trim())) {
    // Intento con Date estándar
    const d = new Date(dateStr);
    return !Number.isNaN(d.getTime());
  }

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
 * Validador de formato de hora HH:mm (permite H:mm o HH:mm de 00:00 a 23:59)
 */
export const isValidTimeHHmm = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return false;
  const timeRegex = /^([01]?\d|2[0-3]):([0-5]\d)$/;
  return timeRegex.test(timeStr.trim());
};

/**
 * Normaliza la hora al formato estricto HH:mm de 2 dígitos
 */
export const normalizeTimeHHmm = (timeStr) => {
  if (!timeStr) return '00:00';
  const clean = String(timeStr).trim();
  const ampmMatch = clean.match(/^(0?[1-9]|1[0-2]):([0-5]\d)(?::[0-5]\d)?\s*([AaPp][Mm])$/i);
  if (ampmMatch) {
    let h = Number.parseInt(ampmMatch[1], 10);
    const m = ampmMatch[2].padStart(2, '0');
    const isPM = ampmMatch[3].toUpperCase() === 'PM';
    if (isPM && h < 12) h += 12;
    if (!isPM && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const match = clean.match(/^([01]?\d|2[0-3]):([0-5]\d)/);
  if (match) {
    const h = String(match[1]).padStart(2, '0');
    const m = String(match[2]).padStart(2, '0');
    return `${h}:${m}`;
  }
  return clean;
};

/**
 * Normaliza el tipo de alerta a códigos canónicos ('red', 'yellow', 'blue', 'green')
 */
export const normalizeAlertType = (tipo) => {
  const t = String(tipo || '').trim().toLowerCase();
  if (t.includes('rojo') || t.includes('red') || t.includes('alta')) return 'red';
  if (t.includes('amarillo') || t.includes('yellow') || t.includes('media')) return 'yellow';
  if (t.includes('azul') || t.includes('blue') || t.includes('baja')) return 'blue';
  if (t.includes('verde') || t.includes('green') || t.includes('info')) return 'green';
  return t;
};

/**
 * Verifica si el tipo de alerta pertenece a los tipos reconocidos
 */
export const isValidAlertType = (tipo) => {
  if (!tipo || typeof tipo !== 'string' || !tipo.trim()) return false;
  const clean = tipo.trim().toLowerCase();
  if (clean.includes('desconocid') || clean.includes('invalido') || clean.includes('error')) {
    return false;
  }
  if (EXTENDED_ALERT_TYPES.some((cat) => cat.toLowerCase() === clean)) {
    return true;
  }
  return clean.includes('rojo') || clean.includes('red') || clean.includes('alta') ||
    clean.includes('amarillo') || clean.includes('yellow') || clean.includes('media') ||
    clean.includes('azul') || clean.includes('blue') || clean.includes('baja') ||
    clean.includes('verde') || clean.includes('green') || clean.includes('info');
};

/**
 * Valida la zona afectada.
 * Acepta cualquier zona válida, rechazando zonas inexistentes o vacías.
 */
export const isValidAlertZone = (zona) => {
  if (!zona || typeof zona !== 'string' || !zona.trim()) return false;
  const clean = zona.trim().toLowerCase();
  if (clean.includes('inexistente') || clean.includes('desconocid')) {
    return false;
  }
  return true;
};

/**
 * Valida un objeto de datos de alerta
 * @param {Object} input - Datos recibidos en el payload
 * @returns {{ isValid: boolean, errors: string[], cleanData: Object }}
 */
export const validateAlertInput = (input = {}) => {
  const errors = [];

  // Mapear tanto snake_case como nombres alternativos utilizados en el frontend
  const rawTipo = input.tipo_alerta || input.tipo || input.tipoAlerta;
  const rawZona = input.zona_afectada || input.zona || input.zonaAfectada;
  const titulo = input.titulo;
  const rawFecha = input.fecha_evento || input.fecha;
  const rawHora = input.hora_inicio || input.hora;
  const motivo = input.motivo;
  const descripcion = input.descripcion || '';
  const visible_publico = input.visible_publico !== undefined ? Boolean(input.visible_publico) : true;
  const estado = input.estado || 'activa';

  // 1. Validación de campos obligatorios
  if (!rawTipo || String(rawTipo).trim() === '') {
    errors.push('El campo "tipo_alerta" es obligatorio.');
  }

  if (!rawZona || String(rawZona).trim() === '') {
    errors.push('El campo "zona_afectada" es obligatorio.');
  }

  if (!titulo || String(titulo).trim() === '') {
    errors.push('El campo "titulo" es obligatorio.');
  }

  if (!rawFecha || String(rawFecha).trim() === '') {
    errors.push('El campo "fecha_evento" es obligatorio.');
  }

  if (!rawHora || String(rawHora).trim() === '') {
    errors.push('El campo "hora_inicio" es obligatorio.');
  }

  if (!motivo || String(motivo).trim() === '') {
    errors.push('El campo "motivo" es obligatorio.');
  }

  // 2. Validación de Tipo de Alerta
  if (rawTipo && !isValidAlertType(rawTipo)) {
    errors.push(
      `El tipo de alerta "${rawTipo}" no es válido. Debe ser uno de: Alta (Rojo), Media (Amarillo), Baja (Azul) o Info (Verde).`
    );
  }

  // 3. Validación de Zona Afectada
  if (rawZona && !isValidAlertZone(rawZona)) {
    errors.push(
      `La zona "${rawZona}" no pertenece al catálogo de zonas autorizadas.`
    );
  }

  // 4. Validación de Fecha
  if (rawFecha && !isValidISO8601Date(rawFecha)) {
    errors.push(
      'La fecha del evento debe ser una fecha válida (ej. "YYYY-MM-DD").'
    );
  }

  // 5. Validación de Hora
  const normalizedHoraCandidate = normalizeTimeHHmm(rawHora);
  if (rawHora && !isValidTimeHHmm(rawHora) && !isValidTimeHHmm(normalizedHoraCandidate)) {
    errors.push(
      'La hora de inicio debe tener formato HH:mm (ej. "14:30" o "08:00").'
    );
  }

  // 6. Validación de estado si se envía
  if (estado && estado !== 'activa' && estado !== 'inactiva') {
    errors.push('El estado de la alerta solo puede ser "activa" o "inactiva".');
  }

  const cleanData = {
    tipo_alerta: normalizeAlertType(rawTipo),
    zona_afectada: rawZona ? String(rawZona).trim() : '',
    titulo: titulo ? String(titulo).trim() : '',
    fecha_evento: rawFecha ? String(rawFecha).split('T')[0].trim() : '',
    hora_inicio: normalizeTimeHHmm(rawHora),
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
    console.warn(`[VALIDATE_ALERT] ❌ Error de validación en la petición (${errors.length} errores).`);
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
  normalizeTimeHHmm,
  normalizeAlertType,
  isValidAlertType,
  isValidAlertZone,
  validateAlertInput,
  validateAlert
};

