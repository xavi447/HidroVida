import React, { useEffect } from 'react';
import iconUbicacion from '../../assets/Vector.svg';
import iconContacto from '../../assets/icon-perfil.svg';

const IncidentDetailModal = ({ incident, onClose, onResolve, onOpenResolve }) => {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  if (!incident) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const getPriorityClass = (prioridad) => {
    if (prioridad === 'ALTA') return 'inc-badge-red';
    if (prioridad === 'MEDIA') return 'inc-badge-yellow';
    return 'inc-badge-blue';
  };

  const getStatusClass = (estado) => {
    if (!estado) return 'pendiente';
    return estado.toLowerCase().replace(' ', '-').replace('ó', 'o');
  };

  return (
    <div
      className="inc-modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose?.(); }}
    >
      <div className="inc-modal-content" role="dialog" aria-modal="true">
        <button className="inc-modal-close" onClick={onClose} title="Cerrar">&times;</button>
        
        <div className="inc-modal-header">
          <h2>Detalle de Incidencia</h2>
          <span className={`inc-badge ${getPriorityClass(incident.prioridad)}`}>
            {incident.categoria.toUpperCase()}
          </span>
        </div>
        
        <div className="inc-modal-body">
          <div className="inc-modal-section">
            <h4>Descripción del Problema</h4>
            <p className="inc-desc-text">{incident.descripcion}</p>
          </div>
          
          <div className="inc-modal-section">
            <h4>Ubicación Exacta</h4>
            <p><img src={iconUbicacion} alt="Ubicación" className="inc-micro-icon" /> {incident.zona}</p>
          </div>

          <div className="inc-modal-section">
            <h4>Datos de Contacto</h4>
            <p><img src={iconContacto} alt="Contacto" className="inc-micro-icon" /> {incident.usuario.nombre} - Tel: {incident.usuario.telefono}</p>
          </div>
          
          <div className="inc-modal-section">
            <h4>Estado Actual</h4>
            <div className="inc-status-indicator">
              <span className={`status-dot ${getStatusClass(incident.estado)}`}></span> {incident.estado}
            </div>
          </div>
        </div>
        
        <div className="inc-modal-footer">
          <button className="btn-modal-cancel" onClick={onClose}>Cerrar</button>
          <button 
            className="btn-modal-resolve" 
            onClick={() => { 
              if (onOpenResolve) {
                onOpenResolve(incident);
              } else if (onResolve) {
                onResolve(incident.id);
              }
              onClose(); 
            }}
          >
            Resolver
          </button>
        </div>
      </div>
    </div>
  );
};

export default IncidentDetailModal;
