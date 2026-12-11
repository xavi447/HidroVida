import React from 'react';
import iconUbicacion from '../../assets/Vector.svg';
import iconContacto from '../../assets/icon-perfil.svg';
import iconResolver from '../../assets/cuida_check-circle-outline.svg';

const IncidentCard = ({ incident, onOpenResolve, onResolve, onClick }) => {
  const formatDate = (isoString) => {
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'p. m.' : 'a. m.';
    hours = hours % 12;
    hours = hours ? hours : 12; 
    const strHours = String(hours).padStart(2, '0');
    
    return `${day}/${month}/${year} ${strHours}:${minutes} ${ampm}`;
  };

  const getPriorityClass = (prioridad) => {
    if (prioridad === 'ALTA') return 'inc-badge-red';
    if (prioridad === 'MEDIA') return 'inc-badge-yellow';
    return 'inc-badge-blue';
  };

  return (
    <div
      className="inc-card"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.(e);
        }
      }}
    >
      <div className="inc-card-header">
        <span className={`inc-badge ${getPriorityClass(incident.prioridad)}`}>
          {incident.categoria.toUpperCase()}
        </span>
        <span className="inc-date">{formatDate(incident.fecha)}</span>
      </div>
      <div className="inc-card-body">
        <p className="inc-detail"><strong>Detalle:</strong> {incident.descripcion}</p>
        <p className="inc-location">
          <img src={iconUbicacion} alt="Ubicación" className="inc-micro-icon" /> <strong>Ubicación:</strong> {incident.zona}
        </p>
        <p className="inc-contact">
          <img src={iconContacto} alt="Contacto" className="inc-micro-icon" /> <strong>Contacto:</strong> {incident.usuario.nombre} - {incident.usuario.telefono}
        </p>
      </div>
      <div className="inc-card-footer">
        <button 
          className="btn-resolve" 
          onClick={(e) => { 
            e.stopPropagation(); 
            if (onOpenResolve) {
              onOpenResolve(incident);
            } else if (onResolve) {
              onResolve(incident.id);
            }
          }}
        >
          <img src={iconResolver} alt="Resolver" className="resolve-icon" /> Resolver
        </button>
      </div>
    </div>
  );
};

export default IncidentCard;
