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

  const rawAlerts = propAlerts !== undefined && propAlerts !== null ? propAlerts : (alertsData || []);

  const normalizedAlerts = rawAlerts.slice(0, 5).map(alert => {
    let sev = alert.severity;
    if (!sev) {
      if (alert.tipo === 'red' || alert.tipo === 'rojo') sev = 'ALTA';
      else if (alert.tipo === 'yellow' || alert.tipo === 'amarillo') sev = 'MEDIA';
      else sev = 'INFO';
    }

    let displayText = '';
    if (alert.displayText) {
      displayText = alert.displayText;
    } else if (alert.motivo) {
      displayText = alert.fecha ? `${alert.motivo} (${String(alert.fecha).replace(/\n/g, ' ')})` : alert.motivo;
    } else if (alert.descripcion) {
      displayText = alert.descripcion;
    } else {
      displayText = String(alert.fecha || '').replace(/\n/g, ' ');
    }

    return {
      id: alert.id || alert.id_alerta,
      severity: sev,
      title: alert.titulo || alert.title || 'Alerta',
      displayText
    };
  });

  const handleViewAll = (e) => {
    if (e) e.preventDefault();
    const el = document.getElementById('admin-control-console');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const renderAlertIcon = (severity) => {
    if (severity === 'ALTA') {
      return <img src={iconAlertRed} alt="Alerta activa" className="pill-icon-img red-icon" />;
    }
    if (severity === 'MEDIA') {
      return <img src={iconBellYellow} alt="Próximo corte" className="pill-icon-img yellow-icon" />;
    }
    return <img src={iconInfoBlue} alt="Información" className="pill-icon-img info-icon" />;
  };

  return (
    <div className="recent-alerts-widget-card">
      <div className="alerts-widget-header">
        <h2 className="alerts-widget-title">Alertas recientes</h2>
      </div>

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

                  <div className="alert-pill-text">
                    <span>{alert.displayText}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="alerts-widget-footer">
        <button 
          className="btn-view-all-alerts"
          onClick={handleViewAll}
          style={{ cursor: 'pointer' }}
          aria-label="Ver todas las alertas"
        >
          Ver todas &rarr;
        </button>
      </div>
    </div>
  );
};

export default RecentAlertsWidget;
