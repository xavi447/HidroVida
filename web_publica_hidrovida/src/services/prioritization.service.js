import { INCIDENT_PRIORITIES, INCIDENT_PRIORITY_WEIGHTS, IncidentModel } from '../models/Incident.js';

/**
 * Ponderaciones para los tipos de incidencia
 */
export const TYPE_WEIGHTS = [
  {
    keywords: ['fuga mayor', 'tuberia rota', 'tubería rota', 'rotura matriz', 'contaminacion', 'contaminación', 'agua con quimico', 'sin agua total'],
    puntos: 50,
    categoria: 'Falla Severa/Contaminación'
  },
  {
    keywords: ['agua turbia', 'agua sucia', 'mal olor', 'fuga importante', 'olor extraño', 'sedimento'],
    puntos: 35,
    categoria: 'Calidad de Agua / Fuga Relevante'
  },
  {
    keywords: ['presion baja', 'presión baja', 'fuga menor', 'goteo', 'sin agua', 'corte no programado'],
    puntos: 20,
    categoria: 'Servicio Reducido / Fuga Menor'
  },
  {
    keywords: ['consulta', 'facturacion', 'facturación', 'recibo', 'tramite', 'trámite', 'administrativo', 'otro'],
    puntos: 10,
    categoria: 'Consulta o Trámite Administrativo'
  }
];

/**
 * Ponderaciones según la zona y alcance crítico
 */
export const ZONE_WEIGHTS = [
  {
    keywords: ['todo el cantón', 'todo el canton', 'hospital', 'clinica', 'clínica', 'escuela', 'colegio', 'comunidad central'],
    puntos: 30,
    alcance: 'Crítico / Amplio'
  },
  {
    keywords: ['sector norte', 'sector sur', 'sector este', 'sector centro', 'sector oriente', 'sector occidente', 'av. principal', 'avenida principal', 'residencial las lomas'],
    puntos: 20,
    alcance: 'Sectorial / Colectivo'
  },
  {
    keywords: ['general', 'calle', 'pasaje', 'casa', 'lote'],
    puntos: 10,
    alcance: 'Puntual / Localizado'
  }
];

/**
 * T-002: Calcula la prioridad automática de una incidencia basada en:
 * 1. Tipo de incidencia (severidad intrínseca)
 * 2. Alcance / Zona afectada (impacto poblacional o instituciones críticas)
 * 3. Cantidad de reportes similares en la misma zona (frecuencia/reincidencia)
 *
 * Garantiza que cada incidencia queda asociada a un ÚNICO nivel entre:
 * 'Crítica' (peso 1), 'Alta' (peso 2), 'Media' (peso 3), 'Baja' (peso 4)
 *
 * @param {object} params
 * @param {string} params.tipo
 * @param {string} params.zona_afectada
 * @param {string} [params.descripcion]
 * @returns {Promise<{
 *   prioridad: 'Crítica'|'Alta'|'Media'|'Baja',
 *   prioridad_peso: number,
 *   score: number,
 *   factores: object
 * }>}
 */
export const calculatePriority = async ({ tipo, zona_afectada, descripcion = '' }, model = IncidentModel) => {
  const cleanTipo = String(tipo || '').toLowerCase().trim();
  const cleanZona = String(zona_afectada || '').toLowerCase().trim();
  const cleanDesc = String(descripcion || '').toLowerCase().trim();
  const textoCompleto = `${cleanTipo} ${cleanDesc}`;

  // 1. Evaluación del Tipo de Incidencia
  let puntosTipo = 10;
  let tipoDetectado = 'General';
  for (const rule of TYPE_WEIGHTS) {
    if (rule.keywords.some(kw => textoCompleto.includes(kw))) {
      puntosTipo = rule.puntos;
      tipoDetectado = rule.categoria;
      break;
    }
  }

  // 2. Evaluación de la Zona Afectada y Alcance
  let puntosZona = 10;
  let alcanceDetectado = 'Local';
  for (const rule of ZONE_WEIGHTS) {
    if (rule.keywords.some(kw => cleanZona.includes(kw))) {
      puntosZona = rule.puntos;
      alcanceDetectado = rule.alcance;
      break;
    }
  }

  // 3. Evaluación de Reincidencia / Reportes Similares en la misma zona (últimas 24h)
  let reportesSimilares = 0;
  try {
    if (model && typeof model.countSimilarReports === 'function') {
      reportesSimilares = await model.countSimilarReports({ tipo: cleanTipo, zona_afectada: cleanZona });
    }
  } catch (_) {
    reportesSimilares = 0;
  }

  let puntosFrecuencia = 0;
  if (reportesSimilares >= 4) {
    puntosFrecuencia = 25; // Reincidencia masiva
  } else if (reportesSimilares >= 2) {
    puntosFrecuencia = 15; // Múltiples reportes en curso
  } else if (reportesSimilares === 1) {
    puntosFrecuencia = 5;
  }

  // 4. Cálculo de Puntaje Total y Clasificación de Prioridad
  const totalScore = puntosTipo + puntosZona + puntosFrecuencia;

  let prioridad;
  if (totalScore >= 75) {
    prioridad = INCIDENT_PRIORITIES.CRITICA; // 'Crítica'
  } else if (totalScore >= 50) {
    prioridad = INCIDENT_PRIORITIES.ALTA;    // 'Alta'
  } else if (totalScore >= 30) {
    prioridad = INCIDENT_PRIORITIES.MEDIA;   // 'Media'
  } else {
    prioridad = INCIDENT_PRIORITIES.BAJA;    // 'Baja'
  }

  const prioridad_peso = INCIDENT_PRIORITY_WEIGHTS[prioridad];

  return {
    prioridad,
    prioridad_peso,
    score: totalScore,
    factores: {
      tipo_detectado: tipoDetectado,
      puntos_tipo: puntosTipo,
      alcance_detectado: alcanceDetectado,
      puntos_zona: puntosZona,
      reportes_similares_previos: reportesSimilares,
      puntos_frecuencia: puntosFrecuencia,
      total_score: totalScore
    }
  };
};

export default {
  calculatePriority,
  TYPE_WEIGHTS,
  ZONE_WEIGHTS
};
