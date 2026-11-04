import React from 'react';
import IncidentCard from './IncidentCard';

const IncidentsList = ({ incidents, onOpenResolve, onResolve, isLoading, error, onRetry, onCardClick }) => {
  if (isLoading) {
    return (
      <div className="inc-empty-state">
        <p>Cargando incidencias...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="inc-empty-state error-state" style={{ borderColor: '#e74c3c' }}>
        <p style={{ color: '#e74c3c', marginBottom: '10px' }}>No fue posible obtener la información de las incidencias.</p>
        <button onClick={onRetry} className="btn-resolve" style={{ margin: '0 auto', border: '1px solid #e74c3c' }}>
          Reintentar
        </button>
      </div>
    );
  }

  if (!incidents || incidents.length === 0) {
    return (
      <div className="inc-empty-state">
        <p>No existen incidencias por atender</p>
      </div>
    );
  }

  return (
    <div className="admin-inc-grid">
      {incidents.map(inc => (
        <IncidentCard 
          key={inc.id} 
          incident={inc} 
          onOpenResolve={onOpenResolve}
          onResolve={onResolve} 
          onClick={() => onCardClick(inc)}
        />
      ))}
    </div>
  );
};

export default IncidentsList;
