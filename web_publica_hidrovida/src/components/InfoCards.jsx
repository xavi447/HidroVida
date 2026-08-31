import { useMemo } from 'react';
import './InfoCards.css';

import iconPh from '../assets/icon-gota usuario.svg';
import iconTanque from '../assets/Nivel de tanque.svg';
import iconReloj from '../assets/Reloj.svg';

const InfoCards = ({ phValue = 7.2, tankLevel = 78, lastUpdate = new Date() }) => {

  // Lógica de estado de pH igual a la del medidor
  const phStatus = useMemo(() => {
    if (phValue >= 6.5 && phValue <= 8.5) {
      return { text: 'Óptimo', color: '#10B981', bg: '#D1FAE5' };
    } else if ((phValue >= 5.5 && phValue < 6.5) || (phValue > 8.5 && phValue <= 9.5)) {
      return { text: 'Revisar', color: '#F59E0B', bg: '#FEF3C7' };
    } else {
      return { text: 'Crítico', color: '#EF4444', bg: '#FEE2E2' };
    }
  }, [phValue]);

  // Formatear la fecha
  const formattedDate = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(lastUpdate);

  const formattedTime = new Intl.DateTimeFormat('es-ES', {
    hour: 'numeric',
    minute: 'numeric',
    hour12: true
  }).format(lastUpdate);

  return (
    <div className="info-cards-container">
      {/* Tarjeta 1: PH */}
      <div className="info-card-item">
        <div className="card-content-wrapper">
          <div className="card-icon">
            <img src={iconPh} alt="PH" />
          </div>
          <div className="card-details">
            <h3 className="card-title-text">PH del Agua</h3>
            <div className="card-value-text">{phValue}</div>
            <div 
              className="card-badge" 
              style={{ color: phStatus.color, backgroundColor: phStatus.bg, border: `1px solid ${phStatus.color}40` }}
            >
              {phStatus.text}
            </div>
            <div className="card-subtext">rango ideal: 6.5 - 8.5</div>
          </div>
        </div>
      </div>

      {/* Tarjeta 2: Nivel de Tanque */}
      <div className="info-card-item">
        <div className="card-content-wrapper">
          <div className="card-details tanque-details">
            <h3 className="card-title-text">Nivel de Tanque</h3>
            <div className="tanque-value-wrapper">
              <div className="card-icon tanque-icon">
                <img src={iconTanque} alt="Tanque" />
              </div>
              <div className="card-value-text">{tankLevel}%</div>
            </div>
          </div>
        </div>
        <div className="progress-bar-container">
          <div className="progress-bar-track">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${tankLevel}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Tarjeta 3: Última medición */}
      <div className="info-card-item">
        <div className="card-content-wrapper">
          <div className="card-icon reloj-icon">
            <img src={iconReloj} alt="Reloj" />
          </div>
          <div className="card-details">
            <h3 className="card-title-text">Última medición</h3>
            <div className="time-text">
              <span className="time-highlight">Hace 14 minutos</span><br />
              {formattedDate}<br />
              a las {formattedTime}
            </div>
            <div className="card-badge link-badge">
              ver en tiempo real
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InfoCards;
