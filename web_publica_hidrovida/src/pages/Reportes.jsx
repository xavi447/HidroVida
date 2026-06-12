import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import aguaSuciaIcon from '../assets/iconos_reporte/agua_sucia.svg';
import sinAguaIcon from '../assets/iconos_reporte/sin_agua.svg';
import malOlorIcon from '../assets/iconos_reporte/mal_olor.svg';
import tuberiaRotaIcon from '../assets/iconos_reporte/tuberia_rota.svg';

const Reportes = () => {
  const navigate = useNavigate();
  const [categoria, setCategoria] = useState('agua_sucia');
  const [detalles, setDetalles] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');

  const categorias = [
    { id: 'agua_sucia', label: 'Agua sucia', icon: aguaSuciaIcon },
    { id: 'sin_agua', label: 'Sin agua', icon: sinAguaIcon },
    { id: 'mal_olor', label: 'Mal olor', icon: malOlorIcon },
    { id: 'tuberia_rota', label: 'Tubería rota', icon: tuberiaRotaIcon },
  ];

  return (
    <div className="reportes-container">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', width: '100%' }}>



        <div className="reportes-section">
          <div className="reportes-title-container">
            <h3 className="reportes-title">
              Categoría del problema <span className="reportes-asterisk">*</span>
            </h3>
            <p className="reportes-subtitle">Selecciona la categoría que mejor describe el problema</p>
          </div>
          <div className="reportes-categories-grid">
            {categorias.map((cat) => (
              <button
                type="button"
                key={cat.id}
                className={`reportes-category-btn ${categoria === cat.id ? 'active' : ''}`}
                onClick={() => setCategoria(cat.id)}
              >
                <img src={cat.icon} alt={cat.label} className="reportes-category-icon" />
                <span className="reportes-category-label">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>



        <div className="reportes-section">
          <div className="reportes-title-container">
            <h3 className="reportes-title">
              Detalles del problema <span className="reportes-asterisk">*</span>
            </h3>
            <p className="reportes-subtitle">Cuentanos más detalles ¿Qué sucedió específicamente?</p>
          </div>
          <textarea
            className="reportes-textarea"
            placeholder="Cuéntenos más detalles ¿Qué sucedió específicamente?"
            value={detalles}
            onChange={(e) => setDetalles(e.target.value)}
          />
        </div>



        <div className="reportes-section">
          <div className="reportes-title-container">
            <h3 className="reportes-title">
              Ubicación <span className="reportes-asterisk">*</span>
            </h3>
            <p className="reportes-subtitle">Indica el lugar donde ocurre el problema</p>
          </div>
          <div className="reportes-location-row">
            <input
              type="text"
              className="reportes-input-text"
              placeholder="Sector/casa/calle/referencia"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
            />
            <button type="button" className="reportes-location-btn">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" />
                <line x1="12" y1="1" x2="12" y2="4" />
                <line x1="12" y1="20" x2="12" y2="23" />
                <line x1="1" y1="12" x2="4" y2="12" />
                <line x1="20" y1="12" x2="23" y2="12" />
              </svg>
              Usar mi ubicación
            </button>
          </div>
        </div>


        <div className="reportes-section">
          <div className="reportes-title-container">
            <h3 className="reportes-title">
              Tu información de contacto <span className="reportes-asterisk">*</span>
            </h3>
            <p className="reportes-subtitle">Para que podamos informarte sobre el seguimiento</p>
          </div>
          <div className="reportes-contact-row">
            <input
              type="text"
              className="reportes-input-text"
              placeholder="Tu nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
            <input
              type="text"
              className="reportes-input-text"
              placeholder="Teléfono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
          </div>
        </div>


        <div className="reportes-actions-row">
          <button type="button" className="reportes-cancel-btn">
            CANCELAR
          </button>
          <button type="button" className="reportes-send-btn" onClick={() => navigate('/Login')}>
            ENVIAR
          </button>
        </div>


        <div className="reportes-banner">
          <div className="reportes-banner-icon-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 11 2 2 4-4" />
            </svg>
          </div>
          <p className="reportes-banner-text">
            La directiva recibirá tu mensaje de inmediato. Un encargado se comunicará contigo en un plazo máximo de 24 horas para darle seguimiento.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Reportes;

