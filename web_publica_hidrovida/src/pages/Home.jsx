import React from 'react';
import tankDesignImg from '../assets/tank_design.jpeg';
import { useNavigate } from 'react-router-dom';


import tipShower from '../assets/Gemini_Generated_Image_3b8qlr3b8qlr3b8q 1.png';
import tipTap from '../assets/image 5.png';
import tipWasher from '../assets/image 4.png';


import iconAlertTriangle from '../assets/Vector.svg';


import iconReporte from '../assets/icon-reporte_seleccionado.svg';

const Home = () => {
  const navigate = useNavigate();

  return (
    <>
      <section className="hero-section" id="hero">
        <div className="hero-text-column">
          <h1>Tu tranquilidad,<br />nuestra prioridad</h1>
          <p>
            Hidrovida te permite monitorear la calidad del<br />
            agua en tiempo real.<br />
            Recibe alertas instantáneas de cortes y reporta<br />
            incidencias fácilmente para asegurar el<br />
            bienestar de tu familia
          </p>
          <button
            className="cta-button"
            id="cta-consultar"
            onClick={() => navigate('/Monitoreo')}
          >
            Consultar calidad del agua
            <span className="cta-arrow">→</span>
          </button>
        </div>

        <div className="hero-image-column">
          <img
            src={tankDesignImg}
            alt="Ilustración de torre de agua elevada en un entorno natural con colinas verdes y río"
            className="hero-image"
          />
        </div>
      </section>


      <div className="home-widgets">


        <div className="alert-box">
          <div className="alert-content">
            <div className="alert-icon">
              <img src={iconAlertTriangle} alt="Alerta" style={{ width: '40px', height: '35px' }} />
            </div>
            <div className="alert-text">
              <h3>Alerta activa</h3>
              <p>Corte de agua hoy<br />2:00 PM - 6:00 PM</p>
            </div>
          </div>
          <button className="btn-alert" onClick={() => navigate('/Alertas')}>Ver todas las alertas →</button>
        </div>


        <div className="dashboard-panel">
          <div className="dashboard-left">
            <h3 className="dashboard-title">¿Cómo está tu agua hoy?</h3>
            <div className="gauge-container">
              <div className="gauge-arc">
                <div className="gauge-inner">
                  <div className="gauge-shield">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="#10b981" strokeWidth="2" fill="#d1fae5" />
                      <path d="M9 12L11 14L15 10" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span>ESTADO GENERAL:</span>
                  <span>SEGURO</span>
                </div>
              </div>
            </div>
          </div>
          <div className="dashboard-stats">
            <div className="stat-item">
              <div className="stat-icon-img">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="#1A3A52" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4zm11.5-2V5h-1v7l-2 3v2h6v-2l-2-3zm-1.5 3h-2l1-1.5 1 1.5z" />
                </svg>
              </div>
              <div className="stat-text">
                <h4>Tu agua hoy:</h4>
                <p>PH 7.2 | Óptimo</p>
                <small>Dentro del rango adecuado</small>
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-icon-img">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" stroke="#1A3A52" strokeWidth="2.5" />
                  <path d="M12 6V12L16 14" stroke="#1A3A52" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="stat-text">
                <h4>Última medición</h4>
                <p>Hace 14 minutos</p>
                <small>Actualización en tiempo real</small>
              </div>
            </div>
          </div>
        </div>


        <div className="report-banner">
          <div className="report-content">
            <div className="report-icon-img">
              <img src={iconReporte} alt="Reporte" style={{ width: '60px', height: '60px' }} />
            </div>
            <div className="report-text">
              <h3>¿Ves algun problema?</h3>
              <p>Reporta incidencias y ayuda a tu comunidad</p>
            </div>
          </div>
          <button className="btn-report" onClick={() => navigate('/Reportes')}>Reportar incidencia →</button>
        </div>


        <div className="tips-section">
          <h3>Consejos para el cuidado del agua</h3>
          <div className="tips-carousel">
            <button className="carousel-arrow">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#1A3A52" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <div className="tips-grid">
              <div className="tip-card">
                <img src={tipShower} alt="Duchas cortas" className="tip-img" />
              </div>
              <div className="tip-card">
                <img src={tipTap} alt="Repara fugas" className="tip-img" />
              </div>
              <div className="tip-card">
                <img src={tipWasher} alt="Lavadora carga completa" className="tip-img" />
              </div>
            </div>
            <button className="carousel-arrow">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#1A3A52" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>
        </div>


        <div className="compliance-banner">
          <div className="compliance-text">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '8px' }}>
              <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="#0ea5e9" strokeWidth="2" fill="none" />
              <path d="M9 12L11 14L15 10" stroke="#0ea5e9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Cumplimos con las normativas de calidad establecidas por las Autoridades</span>
          </div>
          <a onClick={() => navigate('/Monitoreo')} className="compliance-link" style={{ cursor: 'pointer' }}>Ver normativas de la<br />OMS y del MINSAL →</a>
        </div>
      </div>
    </>
  );
};

export default Home;
