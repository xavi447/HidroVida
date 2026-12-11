import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './ActiveAlerts.css';

const ActiveAlerts = ({ alertas }) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (!alertas || alertas.length === 0) return null;

  // Compatibilidad: el campo puede ser 'tipo' (hardcoded/DTO) o 'tipo_alerta' (API crudo)
  const getAlertColor = (a) => (a.tipo || a.tipo_alerta || '').toLowerCase();

  // Buscar alerta activa prioritaria (roja / alta, o la primera disponible)
  const mainAlert = alertas.find(a => getAlertColor(a) === 'red' || getAlertColor(a) === 'alta') || alertas[0];

  if (!mainAlert) return null;

  // Formatear zona asegurando punto final (ej: "Este.")
  const formatZone = (alert) => {
    const raw = (alert.zona || alert.zona_afectada || 'General').trim();
    return raw.endsWith('.') ? raw : `${raw}.`;
  };

  // Formatear fecha al estilo: "5 de Julio de 2026, 1:29AM" o usar la fecha directa
  const formatDate = (alert) => {
    if (alert.fecha_evento) {
      try {
        const rawDate = String(alert.fecha_evento).split('T')[0];
        const parts = rawDate.split('-');
        if (parts.length === 3) {
          const year = parts[0];
          const monthIdx = Number.parseInt(parts[1], 10) - 1;
          const day = Number.parseInt(parts[2], 10);
          const months = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
          ];
          const monthName = months[monthIdx] || parts[1];

          let timeStr = '';
          if (alert.hora_inicio) {
            const timeParts = String(alert.hora_inicio).split(':');
            let hours = Number.parseInt(timeParts[0], 10);
            const minutes = timeParts[1] ? timeParts[1].padStart(2, '0') : '00';
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12 || 12;
            timeStr = `, ${hours}:${minutes}${ampm}`;
          }

          return `${day} de ${monthName} de ${year}${timeStr}`;
        }
      } catch (err) {
        console.warn('Error al formatear fecha de alerta:', err);
      }
    }

    if (alert.fecha) {
      return String(alert.fecha).replace(/\n/g, ' ');
    }

    return 'Hoy';
  };

  const alertColor = getAlertColor(mainAlert);
  const colorClass = (alertColor === 'yellow' || alertColor === 'media') 
    ? 'alert-yellow' 
    : (alertColor === 'blue' || alertColor === 'info') 
      ? 'alert-blue' 
      : 'alert-red';

  return (
    <div className="active-alerts-container">
      <div className={`active-alert-card ${colorClass}`}>
        <div className="active-alert-icon-wrapper">
          <div className="icon-circle">
            <svg 
              width="34" 
              height="34" 
              viewBox="0 0 24 24" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="alert-triangle-svg"
            >
              <path 
                d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" 
                fill="currentColor" 
              />
              <line 
                x1="12" 
                y1="9" 
                x2="12" 
                y2="13.5" 
                stroke="#ffffff" 
                strokeWidth="2.2" 
                strokeLinecap="round" 
              />
              <circle 
                cx="12" 
                cy="16.8" 
                r="1.1" 
                fill="#ffffff" 
              />
            </svg>
          </div>
        </div>

        {/* Contenido central */}
        <div className="active-alert-content">
          <h2 className="active-alert-title">{mainAlert.titulo || 'Alerta activa'}</h2>

          <div className="active-alert-meta">
            <span className="meta-item">
              <svg 
                width="15" 
                height="15" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2.2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>{formatZone(mainAlert)}</span>
            </span>

            <span className="meta-item">
              <svg 
                width="15" 
                height="15" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2.2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span>{formatDate(mainAlert)}</span>
            </span>
          </div>

          <div className="active-alert-reason">
            <strong>Motivo:</strong> {mainAlert.motivo || mainAlert.descripcion || 'Mantenimiento preventivo'}
          </div>
        </div>

        {/* Botón de acción */}
        <div className="active-alert-action">
          <button 
            type="button" 
            className="btn-ver-detalles" 
            onClick={() => navigate(location.pathname.startsWith('/usuario') ? '/usuario/alertas' : '/Alertas')}
          >
            Ver detalles &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActiveAlerts;
