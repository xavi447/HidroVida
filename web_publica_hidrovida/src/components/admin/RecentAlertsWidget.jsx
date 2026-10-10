import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataContext } from '../../App';
import { alertas as initialAlertasFromPage } from '../../pages/Alertas';
import iconAlertRed from '../../assets/Alvertencia.svg';
import iconBellYellow from '../../assets/notificacion.svg';
import iconInfoBlue from '../../assets/info.svg';
import successIcon from '../../assets/success.svg';
import './RecentAlertsWidget.css';

const RecentAlertsWidget = ({ alerts: propAlerts }) => {
  const navigate = useNavigate();
  const { alertsData } = useContext(DataContext) || {};

  // Lista de alertas dinámica sincronizada con Alertas.jsx / DataContext
  const rawAlerts = propAlerts || alertsData || initialAlertasFromPage || [];

  // Normalizar estructura para ser 100% compatible con los campos de Alertas.jsx
  const normalizedAlerts = rawAlerts.map(alert => {
    let sev = alert.severity;
    if (!sev) {
      if (alert.tipo === 'red') sev = 'ALTA';
      else if (alert.tipo === 'yellow') sev = 'MEDIA';
      else sev = 'INFO';
    }

    // Extraer dinámicamente el texto según la severidad y campos reales de Alertas.jsx
    let displayText = '';
    if (alert.displayText) {
      displayText = alert.displayText;
    } else if (sev === 'INFO') {
      displayText = alert.descripcion || alert.description || alert.motivo || alert.fecha || '';
    } else {
      // Para ALTA y MEDIA, mostrar el horario/fecha del corte o reparación programada
      displayText = alert.fecha || alert.repairType || alert.motivo || alert.descripcion || '';
    }

    return {
      id: alert.id,
      severity: sev,
      title: alert.titulo || alert.title || 'Alerta',
      displayText
    };
  });

  const handleViewAll = (e) => {
    if (e) e.preventDefault();
  };

  // Renderizado del ícono correspondiente según severidad
  const renderAlertIcon = (severity) => {
    if (severity === 'ALTA') {
      return <img src={iconAlertRed} alt="Alerta activa" className="pill-icon-img red-icon" />;
    }
    if (severity === 'MEDIA') {
      return <img src={iconBellYellow} alt="Próximo corte" className="pill-icon-img yellow-icon" />;
    }
    // Severidad INFO o informativa
    return <img src={iconInfoBlue} alt="Información" className="pill-icon-img info-icon" />;
  };

  return (
    <div className="recent-alerts-widget-card">
      <div className="alerts-widget-header">
        <h2 className="alerts-widget-title">Alertas recientes</h2>
      </div>

      {/* Renderizado condicional del Empty State */}
      {normalizedAlerts.length === 0 ? (
        <div className="alerts-empty-state">
          <div className="empty-icon-circle">
            <img src={successIcon} alt="Sin alertas" className="empty-state-img" />
          </div>
          <h3 className="empty-state-title">No hay alertas activas</h3>
          <p className="empty-state-subtitle">
            Todos los sistemas de agua están operando con normalidad.
          </p>
        </div>
      ) : (
        <div className="alerts-pills-list">
          {normalizedAlerts.map((alert) => {
            const isHigh = alert.severity === 'ALTA';
            const isMedium = alert.severity === 'MEDIA';
            
            let pillClass = 'pill-info';
            if (isHigh) pillClass = 'pill-alta';
            else if (isMedium) pillClass = 'pill-media';

            return (
              <div key={alert.id} className={`alert-pill-card ${pillClass}`}>
                <div className="alert-pill-icon-wrapper">
                  {renderAlertIcon(alert.severity)}
                </div>

                <div className="alert-pill-content">
                  <h4 className={`alert-pill-title ${isHigh ? 'text-red' : 'text-slate'}`}>
                    {alert.title}
                  </h4>

                  {/* Texto dinámico sincronizado según severidad */}
                  <div className="alert-pill-text">
                    <span>{alert.displayText}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Botón Ver todas ubicado abajo en la esquina derecha */}
      <div className="alerts-widget-footer">
        <button 
          className="btn-view-all-alerts"
          onClick={(e) => e.preventDefault()}
          style={{ cursor: 'default' }}
          aria-label="Ver todas las alertas"
        >
          Ver todas &rarr;
        </button>
      </div>
    </div>
  );
};

export default RecentAlertsWidget;
