import React from 'react';
import './ActiveAlerts.css';

const ActiveAlerts = ({ alertas }) => {

  if (!alertas || alertas.length === 0) return null;

  // Compatibilidad: el campo puede ser 'tipo' (hardcoded/DTO) o 'tipo_alerta' (API crudo)
  const getAlertColor = (a) => (a.tipo || a.tipo_alerta || '').toLowerCase();
  const mainAlert = alertas.find(a => getAlertColor(a) === 'red' || getAlertColor(a) === 'alta');

  // Si no hay alertas rojas/alta este componente se debe de ocultar
  if (!mainAlert) return null;

  return (
    <div className="active-alerts-container">
      <div className="active-alert-card">
        <div className="active-alert-icon-wrapper">
          <div className="icon-circle">
            {mainAlert.icono ? (
              <img src={mainAlert.icono} alt="Advertencia" />
            ) : (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            )}
          </div>
        </div>

        {/* Contenido central */}
        <div className="active-alert-content">
          <h2 className="active-alert-title">{mainAlert.titulo}</h2>

          <div className="active-alert-meta">
            <span className="meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              {mainAlert.zona || mainAlert.zona_afectada}
            </span>
            <span className="meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              {mainAlert.fecha || `${mainAlert.fecha_evento || ''} ${mainAlert.hora_inicio || ''}`}
            </span>
          </div>

          <div className="active-alert-reason">
            <strong>Motivo:</strong> {mainAlert.motivo}
          </div>
        </div>


        <div className="active-alert-action">
          <button className="btn-ver-detalles" onClick={(e) => e.preventDefault()} style={{ cursor: 'default' }}>
            Ver detalles &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActiveAlerts;
