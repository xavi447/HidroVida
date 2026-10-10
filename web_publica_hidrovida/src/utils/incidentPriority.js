export const PRIORITY_LEVELS = {
  ALTA: 3,
  MEDIA: 2,
  BAJA: 1
};

export const INCIDENT_STATUS = {
  PENDIENTE: 'Pendiente',
  REVISION: 'En revisión',
  RESUELTO: 'Resuelto'
};

/**
 * Ordena un arreglo de incidencias priorizando primero por nivel de prioridad (mayor a menor)
 * y resolviendo empates por la fecha del reporte (más reciente primero).
 * 
 * @param {Array} incidents - Lista de incidencias a ordenar.
 * @returns {Array} - Nueva lista de incidencias ordenada.
 */
export const sortIncidents = (incidents) => {
  if (!Array.isArray(incidents)) return [];
  
  return [...incidents].sort((a, b) => {
    const priorityA = PRIORITY_LEVELS[a.prioridad] || 0;
    const priorityB = PRIORITY_LEVELS[b.prioridad] || 0;

    // Ordenar por prioridad (mayor valor primero)
    if (priorityA !== priorityB) {
      return priorityB - priorityA;
    }

    // Desempate por fecha (más reciente primero)
    // Se asume que a.fecha es un string ISO o un timestamp válido
    const dateA = new Date(a.fecha).getTime();
    const dateB = new Date(b.fecha).getTime();
    
    return dateB - dateA;
  });
};

/**
 * Mock data inicial para las incidencias reportadas por los usuarios.
 */
export const mockIncidents = [
  {
    id: 'INC-1001',
    categoria: 'Fuga de agua',
    descripcion: 'Se reporta una fuga importante de agua potable en la acera este de la avenida principal que está afectando el tránsito peatonal.',
    zona: 'Sector Norte, Av. Principal',
    usuario: {
      nombre: 'María Gómez',
      telefono: '555-0123'
    },
    fecha: '2026-06-05T08:30:00Z',
    prioridad: 'ALTA',
    estado: INCIDENT_STATUS.PENDIENTE
  },
  {
    id: 'INC-1002',
    categoria: 'Presión baja',
    descripcion: 'Desde ayer por la tarde la presión del agua es muy débil en toda la cuadra.',
    zona: 'Sector Sur, Calle 8',
    usuario: {
      nombre: 'Carlos Ruiz',
      telefono: '555-0199'
    },
    fecha: '2026-06-04T15:45:00Z',
    prioridad: 'MEDIA',
    estado: INCIDENT_STATUS.REVISION
  },
  {
    id: 'INC-1003',
    categoria: 'Agua turbia',
    descripcion: 'El agua está saliendo con un color ligeramente amarillento, aunque sin mal olor.',
    zona: 'Sector Este, Residencial Las Lomas',
    usuario: {
      nombre: 'Ana Torres',
      telefono: '555-0456'
    },
    fecha: '2026-06-05T09:15:00Z',
    prioridad: 'ALTA',
    estado: INCIDENT_STATUS.PENDIENTE
  },
  {
    id: 'INC-1004',
    categoria: 'Consulta de facturación',
    descripcion: 'Duda respecto al monto del último recibo emitido.',
    zona: 'General',
    usuario: {
      nombre: 'Luis Martínez',
      telefono: '555-0789'
    },
    fecha: '2026-06-02T10:00:00Z',
    prioridad: 'BAJA',
    estado: INCIDENT_STATUS.RESUELTO
  }
];
