import React from 'react';
import iconAlvertenciaReciente from '../../assets/Advertencia_actividad_reciente.svg';
import iconTanqueReciente from '../../assets/Nivel de tanque_actvidad_Reciente.svg';
import iconReciboReciente from '../../assets/recibo_actividad_reciente.svg';

/**
 * Componente ActivityItem (T-008)
 * Procesa un objeto mediante un switch(item.type) para renderizar dinámicamente
 * la variante de evento con sus íconos SVG y formato específico de props.
 */
const ActivityItem = ({ item, isLast }) => {
  if (!item) return null;

  // Procesamiento dinámico según item.type mediante switch
  const renderActivityVariant = () => {
    switch (item.type) {
      case 'sensor': {
        // Lecturas de Sensores: Mapear y maquetar valores numéricos (pH y % de tanque)
        const phFormatted = item.ph !== undefined ? Number(item.ph).toFixed(2) : (item.phValue || '4.50');
        const tankFormatted = item.tankLevel !== undefined ? `${item.tankLevel}%` : (item.tankPercentage || '75%');
        const dateStr = item.date || item.fecha || '';
        const timeStr = item.timeOfDay || item.hora || '';
        const dateTimeFormatted = dateStr && timeStr ? ` - ${dateStr} -${timeStr}` : (dateStr ? ` - ${dateStr}` : '');

        const detailsContent = item.details || (
          <>
            <strong>pH:</strong> {phFormatted} - <strong>Nivel de tanque:</strong> {tankFormatted}{dateTimeFormatted}
          </>
        );

        return {
          badgeClass: 'badge-sensor',
          icon: <img src={iconTanqueReciente} alt="Sensor de Tanque" className="activity-badge-img badge-img-sensor" />,
          title: item.title || 'Lectura de sensores simulada',
          details: detailsContent
        };
      }

      case 'receipt': {
        // Recibos: Mapear íconos de facturación e inyectar número de cuenta, período y monto
        const account = item.accountNumber || item.numeroCuenta || '0001-0002-0003';
        const period = item.period || item.periodo || 'Periodo';
        const amount = item.amount || item.monto || '$3.50';
        const dateStr = item.date || item.fecha || '02/08/26';
        const timeStr = item.timeOfDay || item.hora || '14:35';

        const detailsContent = item.details || (
          <span>
            ({account})-{period}-{amount}-{dateStr}- {timeStr}
          </span>
        );

        return {
          badgeClass: 'badge-receipt',
          icon: <img src={iconReciboReciente} alt="Recibo de Agua" className="activity-badge-img badge-img-receipt" />,
          title: item.title || 'Recibo de agua generado',
          details: detailsContent
        };
      }

      case 'alert':
      case 'failure': {
        // Reporte de Falla: Inyectar ícono de incidencia con props descripción y ubicación
        const desc = item.description || item.descripcion || 'Tubería rota';
        const loc = item.location || item.ubicacion || 'colonia 2- casa 15';
        const dateStr = item.date || item.fecha || '02/03/26';
        const timeStr = item.timeOfDay || item.hora || '7:25';

        const detailsContent = item.details || (
          <span>
            {desc} ({loc}) - {dateStr} - {timeStr}
          </span>
        );

        return {
          badgeClass: 'badge-alert',
          icon: <img src={iconAlvertenciaReciente} alt="Reporte de Falla" className="activity-badge-img badge-img-alert" />,
          title: item.title || 'Reporte de falla recibido',
          details: detailsContent
        };
      }

      default:
        return {
          badgeClass: 'badge-default',
          icon: <span className="badge-dot" />,
          title: item.title || 'Evento del sistema',
          details: item.details || ''
        };
    }
  };

  const { badgeClass, icon, title, details } = renderActivityVariant();

  return (
    <li className="activity-timeline-item" id={`activity-item-${item.id}`}>
      {/* Columna Timeline con nodo e hilo conector continuo */}
      <div className="activity-timeline-node-col">
        <div className={`activity-icon-badge ${badgeClass}`}>
          {icon}
        </div>
        {!isLast && <span className="activity-connector-line" />}
      </div>

      {/* Columna de Contenido */}
      <div className="activity-timeline-content-col">
        <h4 className="activity-item-title">{title}</h4>
        <p className="activity-item-details">{details}</p>
      </div>

      {/* Columna de Tiempo */}
      <div className="activity-timeline-time-col">
        <span className="activity-time-text">{item.time || 'Reciente'}</span>
      </div>
    </li>
  );
};

export default ActivityItem;
