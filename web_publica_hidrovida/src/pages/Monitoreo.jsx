import React, { useState, useEffect } from 'react';
import './Monitoreo.css';

const Monitoreo = () => {
  const [phData, setPhData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPhData(7.2);
      setLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const getPhStatus = (ph) => {
    if (ph >= 6.5 && ph <= 8.5) return { text: 'Normal', color: '#38C61B', icon: 'check' };
    if ((ph >= 5.5 && ph < 6.5) || (ph > 8.5 && ph <= 9.5)) return { text: 'Revisar', color: '#F5A623', icon: 'alert' };
    return { text: 'Peligro', color: '#D0021B', icon: 'warning' };
  };

  return (
    <div className="monitoreo-container">

      <div className="monitoreo-left">

        <div className="ph-card">
          <div className="ph-title">PH ACTUAL</div>
          {loading ? (
            <div style={{ padding: '40px 0', color: '#243B4A', fontSize: '1.2rem', fontWeight: '500' }}>Cargando sensor...</div>
          ) : phData === null ? (
            <div style={{ padding: '40px 0', color: '#D0021B', fontSize: '1.2rem', fontWeight: '500' }}>Sin datos del sensor</div>
          ) : (
            <>
              <div className="ph-value" style={{ color: getPhStatus(phData).color }}>
                {phData}
              </div>
              <div
                className="ph-badge"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontWeight: '600',
                  backgroundColor: getPhStatus(phData).color + '20',
                  color: getPhStatus(phData).color,
                  border: `1px solid ${getPhStatus(phData).color}`
                }}
              >
                {getPhStatus(phData).icon === 'check' && (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                    <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
                  </svg>
                )}
                {getPhStatus(phData).icon === 'alert' && (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                )}
                {getPhStatus(phData).icon === 'warning' && (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                )}
                {getPhStatus(phData).text}
              </div>
            </>
          )}
        </div>

        <div className="info-row">
          <div className="info-icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z" />
            </svg>
          </div>
          <div className="info-content">
            <div className="info-title">Última actualización</div>
            <div className="info-subtitle">hace 5 minutos</div>
          </div>
        </div>

        <div className="info-row" style={{ flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', width: '100%' }}>
            <div className="info-icon" style={{ display: 'flex', alignItems: 'center' }}>
              <svg viewBox="0 0 42 42" fill="currentColor" stroke="none" style={{ width: '28px', height: '28px' }}>
                <path d="M21 3.60205C21 3.60205 9.1875 16.5876 9.1875 25.7751C9.1875 33.0234 13.7517 37.5876 21 37.5876C28.2483 37.5876 32.8125 33.0234 32.8125 25.7751C32.8125 16.5876 21 3.60205 21 3.60205ZM22.3125 33.322V31.3532C23.6174 31.3517 24.8684 30.8327 25.7911 29.91C26.7138 28.9873 27.2329 27.7362 27.2344 26.4313H29.2031C29.2012 28.2583 28.4746 30.0098 27.1828 31.3016C25.8909 32.5934 24.1394 33.32 22.3125 33.322Z" />
              </svg>
            </div>
            <div className="info-content">
              <div className="info-title">Nivel de tanque</div>
              <div className="progress-container">
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill"></div>
                </div>
                <div className="progress-labels">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                  <span>75%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="status-card">
          <div className="status-icon-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <div className="status-text-title">El agua es apta para el consumo</div>
            <div className="status-text-desc">Todos los parámetros dentro del<br />rango del MINSAL</div>
          </div>
        </div>

      </div>


      <div className="monitoreo-right">

        <div className="info-card">
          <div className="card-header">
            <svg viewBox="0 0 42 42" fill="currentColor" stroke="none" style={{ width: '22px', height: '22px' }}>
              <path d="M21 3.60205C21 3.60205 9.1875 16.5876 9.1875 25.7751C9.1875 33.0234 13.7517 37.5876 21 37.5876C28.2483 37.5876 32.8125 33.0234 32.8125 25.7751C32.8125 16.5876 21 3.60205 21 3.60205ZM22.3125 33.322V31.3532C23.6174 31.3517 24.8684 30.8327 25.7911 29.91C26.7138 28.9873 27.2329 27.7362 27.2344 26.4313H29.2031C29.2012 28.2583 28.4746 30.0098 27.1828 31.3016C25.8909 32.5934 24.1394 33.32 22.3125 33.322Z" />
            </svg>
            <div className="card-title">¿Qué significa el color del indicador?</div>
          </div>
          <div className="color-indicators">
            <div className="color-item">
              <div className="circle green"></div>
              Seguro
            </div>
            <div className="color-item">
              <div className="circle yellow"></div>
              Revisar
            </div>
            <div className="color-item">
              <div className="circle red"></div>
              No tomar
            </div>
          </div>
        </div>

        <div className="info-card">
          <div className="card-header">
            <svg viewBox="0 0 42 42" fill="currentColor" stroke="none" style={{ width: '22px', height: '22px' }}>
              <path d="M21 3.60205C21 3.60205 9.1875 16.5876 9.1875 25.7751C9.1875 33.0234 13.7517 37.5876 21 37.5876C28.2483 37.5876 32.8125 33.0234 32.8125 25.7751C32.8125 16.5876 21 3.60205 21 3.60205ZM22.3125 33.322V31.3532C23.6174 31.3517 24.8684 30.8327 25.7911 29.91C26.7138 28.9873 27.2329 27.7362 27.2344 26.4313H29.2031C29.2012 28.2583 28.4746 30.0098 27.1828 31.3016C25.8909 32.5934 24.1394 33.32 22.3125 33.322Z" />
            </svg>
            <div className="card-title">¿Qué es el pH del agua?</div>
          </div>
          <div className="card-desc">
            Mide si el agua es ácida o básica. Un pH entre 6.5 y 8.5 es seguro para tomar.
          </div>
          <div className="standards">
            <div className="standard-item green">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
              </svg>
              MINSAL: 6.5 - 8.5
            </div>
            <div className="standard-item dark">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /><path d="M2 12h20" />
              </svg>
              OMS: 6.5 - 8.5
            </div>
          </div>
        </div>

        <div className="info-card">
          <div className="card-header">
            <svg viewBox="0 0 25 27" fill="currentColor" stroke="none" style={{ width: '22px', height: '22px' }}>
              <path d="M2.80763 27C1.63077 27 0.794512 26.4315 0.298846 25.2945C-0.196819 24.1575 -0.0759027 23.101 0.661596 22.125L8.3458 12V3H6.96126C6.56897 3 6.24037 2.856 5.97546 2.568C5.71055 2.28 5.57764 1.924 5.57672 1.5C5.57579 1.076 5.70871 0.72 5.97546 0.432C6.24222 0.144 6.57082 0 6.96126 0H18.0376C18.4299 0 18.7589 0.144 19.0248 0.432C19.2906 0.72 19.423 1.076 19.4221 1.5C19.4212 1.924 19.2883 2.2805 19.0234 2.5695C18.7585 2.8585 18.4299 3.002 18.0376 3H16.653V12L24.3372 22.125C25.0757 23.1 25.197 24.1565 24.7014 25.2945C24.2057 26.4325 23.369 27.001 22.1912 27H2.80763Z" />
            </svg>
            <div className="card-title">¿Qué es el cloro residual?</div>
          </div>
          <div className="card-desc">
            El cloro mata bacterias en el agua. Debe estar entre 0.3 y 1.5 mg/L para ser seguro.
          </div>
          <div className="standards">
            <div className="standard-item green">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
              </svg>
              MINSAL: 0.3 - 1.5 mg/L
            </div>
            <div className="standard-item dark">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /><path d="M2 12h20" />
              </svg>
              OMS: 0.2 - 1.0 mg/L
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Monitoreo;
