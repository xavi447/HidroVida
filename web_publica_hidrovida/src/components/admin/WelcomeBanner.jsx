import React, { useState } from 'react';
import calendarioIcon from '../../assets/calendario.svg';
import './WelcomeBanner.css';

const WelcomeBanner = () => {
  const [dateRange, setDateRange] = useState('1 Sep 2026 - 1 Oct 2026');
  const adminName = "Administrador";

  return (
    <div className="welcome-banner-wrapper">
      <div className="welcome-banner-container">
        <div className="welcome-banner-left">
          <h1 className="welcome-banner-title">¡Bienvenido, {adminName}!</h1>
          <p className="welcome-banner-subtitle">Resumen general del sistema de monitoreo de agua</p>
        </div>

        <div className="welcome-banner-right">
          <div className="date-picker-ui">
            <img src={calendarioIcon} alt="Calendario" className="calendar-icon" />
            <span className="date-picker-text">{dateRange}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomeBanner;
