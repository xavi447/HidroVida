import React, { useState, useContext } from 'react';
import { DataContext } from '../../App';
import iconListaAlertas from '../../assets/Alertas_Activas_Admindash.svg';
import iconUbicacion from '../../assets/Vector.svg';
import iconEliminar from '../../assets/ix_error.svg';
import iconCampana from '../../assets/icon-notificacion.svg';
import './AdminAlertsList.css';

const SEVERITY_CONFIG = {
  red: { label: 'ALTA', className: 'badge-red' },
  rojo: { label: 'ALTA', className: 'badge-red' },
  alta: { label: 'ALTA', className: 'badge-red' },
  yellow: { label: 'MEDIA', className: 'badge-yellow' },
  amarillo: { label: 'MEDIA', className: 'badge-yellow' },
  media: { label: 'MEDIA', className: 'badge-yellow' },
  blue: { label: 'BAJA', className: 'badge-blue' },
  azul: { label: 'BAJA', className: 'badge-blue' },
  baja: { label: 'BAJA', className: 'badge-blue' },
  green: { label: 'INFORMATIVA', className: 'badge-green' },
  verde: { label: 'INFORMATIVA', className: 'badge-green' },
  info: { label: 'INFORMATIVA', className: 'badge-green' },
  informativa: { label: 'INFORMATIVA', className: 'badge-green' }
};

const getSeverityMeta = (tipo) =>
  SEVERITY_CONFIG[String(tipo || '').trim().toLowerCase()] || { label: 'INFORMATIVA', className: 'badge-gray' };

const AdminAlertsList = ({ onAlertDeleted }) => {
  const { alertsData, setAlertsData, refreshAlerts } = useContext(DataContext);
  const [alertToDelete, setAlertToDelete] = useState(null);

  const handleDeleteClick = (alert) => {
    setAlertToDelete(alert);
  };

  const confirmDelete = async () => {
    if (alertToDelete) {
      const token = localStorage.getItem('token');
      const idToDeactivate = alertToDelete.id_alerta || alertToDelete.id;

      // Actualización reactiva inmediata en el estado compartido
      const updatedAlerts = (alertsData || []).filter(a => a.id !== idToDeactivate && a.id_alerta !== idToDeactivate);
      setAlertsData(updatedAlerts);

      try {
        if (token && idToDeactivate) {
          await fetch(`/api/alerts/${idToDeactivate}/deactivate`, {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
        }
      } catch (err) {
        console.warn('Error al desactivar alerta:', err.message);
      }

      if (refreshAlerts) {
        setTimeout(() => refreshAlerts(), 400);
      }

      setAlertToDelete(null);
      if (onAlertDeleted) {
        onAlertDeleted();
      }
    }
  };

  const cancelDelete = () => {
    setAlertToDelete(null);
  };

  return (
    <div className="admin-alerts-list-container">
      <h3 className="admin-alerts-title">
        <img src={iconListaAlertas} alt="Lista" style={{ width: '18px', height: '18px' }} /> Alertas Activas en el Sistema
      </h3>

      <div className="admin-alerts-list">
        {(!alertsData || alertsData.length === 0) ? (
          <div className="empty-state">
            <img src={iconCampana} alt="Vacio" style={{ width: '48px', height: '48px', opacity: 0.5, marginBottom: '8px' }} />
            <p>No hay alertas activas en el sistema en este momento.</p>
          </div>
        ) : (
          alertsData.map((alerta) => {
            const severityMeta = getSeverityMeta(alerta.tipo || alerta.severity);
            return (
            <div key={alerta.id} className="admin-alert-card">
              <div className="admin-alert-content">
                <div className="admin-alert-header">
                  <span className={`severity-badge ${severityMeta.className}`}>
                    {severityMeta.label}
                  </span>
                  <span className="admin-alert-title">{alerta.titulo}</span>
                </div>
                <div className="admin-alert-details">
                  <img src={iconUbicacion} alt="Ubicación" style={{ width: '12px', height: '12px', opacity: 0.7 }} />
                  <span className="admin-alert-zone">{alerta.zona}</span>
                  <span className="admin-alert-separator">|</span>
                  <span className="admin-alert-date">{alerta.fecha}</span>
                </div>
              </div>
              <button 
                className="btn-delete-alert"
                onClick={() => handleDeleteClick(alerta)}
                title="Eliminar alerta"
              >
                <img src={iconEliminar} alt="Eliminar" style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
            );
          })
        )}
      </div>

      {alertToDelete && (
        <div className="delete-modal-overlay">
          <div className="delete-modal-content">
            <h4>¿Eliminar alerta?</h4>
            <p>¿Estás seguro que deseas eliminar permanentemente la alerta <strong>"{alertToDelete.titulo}"</strong>?</p>
            <div className="delete-modal-actions">
              <button className="btn-cancel" onClick={cancelDelete}>Cancelar</button>
              <button className="btn-confirm-delete" onClick={confirmDelete}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAlertsList;
