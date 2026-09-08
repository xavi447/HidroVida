import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ActiveAlerts.css';

const ActiveAlerts = ({ alertas }) => {
  const navigate = useNavigate();
  
  if (!alertas || alertas.length === 0) return null;

  // Filtrar la primera alerta roja (mayor prioridad)
  const mainAlert = alertas.find(a => a.tipo === 'red');

  // Si no hay alertas rojas, retornamos null (se oculta el componente)
  if (!mainAlert) return null;

  return (
    <div className="active-alerts-container">
      <div className="active-alert-card">
        {/* Icono izquierdo */}
        <div className="active-alert-icon-wrapper">
          <div className="icon-circle">
            <img src={mainAlert.icono} alt="Advertencia" />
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
              {mainAlert.zona}
            </span>
            <span className="meta-item">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              {mainAlert.fecha}
            </span>
          </div>
          
          <div className="active-alert-reason">
            <strong>Motivo:</strong> {mainAlert.motivo}
          </div>
        </div>

        {/* Botón derecho */}
        <div className="active-alert-action">
          <button className="btn-ver-detalles" onClick={() => navigate('/usuario/alertas')}>
            Ver detalles &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActiveAlerts;
