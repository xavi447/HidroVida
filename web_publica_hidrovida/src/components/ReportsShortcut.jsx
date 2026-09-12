import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ReportsShortcut.css';
import alertIcon from '../assets/Vector (2).svg';

const ReportsShortcut = () => {
  const navigate = useNavigate();

  return (
    <div className="reports-shortcut-container" onClick={() => navigate('/usuario/reportes')}>
      <div className="reports-shortcut-card">
        <div className="reports-icon-wrapper">
          <img src={alertIcon} alt="Alerta" className="reports-icon" />
        </div>
        
        <div className="reports-text-content">
          <h3>¿Ves algun problema?</h3>
          <p>Reporta incidencias y ayuda a tu comunidad</p>
        </div>
        
        <button className="reports-action-btn">
          Reportar incidencia &rarr;
        </button>
      </div>
    </div>
  );
};

export default ReportsShortcut;
