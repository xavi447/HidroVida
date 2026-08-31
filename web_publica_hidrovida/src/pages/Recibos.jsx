import React from 'react';

const Recibos = () => {
  return (
    <div className="alertas-page"> {/* Usando clase general por ahora */}
      <div className="alertas-header">
        <h1 className="alertas-title">Mis Recibos</h1>
        <p className="alertas-sub">Visualiza el historial de tus recibos pagados y pendientes.</p>
      </div>
      
      <div className="alertas-empty">
        <h4>No tienes recibos en este momento</h4>
      </div>
    </div>
  );
};

export default Recibos;
