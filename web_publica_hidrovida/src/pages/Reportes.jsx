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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const categorias = [
    { id: 'agua_sucia', label: 'Agua sucia', icon: aguaSuciaIcon },
    { id: 'sin_agua', label: 'Sin agua', icon: sinAguaIcon },
    { id: 'mal_olor', label: 'Mal olor', icon: malOlorIcon },
    { id: 'tuberia_rota', label: 'Tubería rota', icon: tuberiaRotaIcon },
  ];

  const handleSend = async () => {
    setFeedback(null);

    if (!detalles.trim() || detalles.trim().length < 5) {
      setFeedback({ type: 'error', message: 'Por favor describa los detalles del problema (mínimo 5 caracteres).' });
      return;
    }

    if (!ubicacion.trim() || ubicacion.trim().length < 3) {
      setFeedback({ type: 'error', message: 'Por favor indique la ubicación del problema (mínimo 3 caracteres).' });
      return;
    }

    const catObj = categorias.find(c => c.id === categoria);
    const catLabel = catObj ? catObj.label : 'Incidencia de agua';

    let descFinal = detalles.trim();
    if (nombre.trim() || telefono.trim()) {
      descFinal += ` [Contacto: ${nombre.trim()} - ${telefono.trim()}]`;
    }

    const payload = {
      tipo: catLabel,
      descripcion: descFinal,
      zona_afectada: ubicacion.trim()
    };

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setFeedback({ type: 'success', message: '¡Tu reporte ha sido enviado y registrado exitosamente en el sistema!' });
        setDetalles('');
        setUbicacion('');
        setNombre('');
        setTelefono('');
      } else {
        const data = await res.json().catch(() => ({}));
        setFeedback({ type: 'error', message: data.error || 'No fue posible registrar el reporte. Intente nuevamente.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: 'Error de conexión con el servidor. Intente nuevamente.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="reportes-container">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', width: '100%' }}>

        {feedback && (
          <div style={{
            padding: '14px 18px',
            borderRadius: '10px',
            fontWeight: 500,
            fontSize: '15px',
            backgroundColor: feedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
            color: feedback.type === 'success' ? '#166534' : '#991b1b',
            border: feedback.type === 'success' ? '1px solid #86efac' : '1px solid #fecaca'
          }}>
            {feedback.message}
          </div>
        )}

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
            <button 
              type="button" 
              className="reportes-location-btn"
              onClick={() => {
                if (navigator.geolocation) {
                  navigator.geolocation.getCurrentPosition(
                    (pos) => setUbicacion(`Sector GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`),
                    () => setUbicacion('Sector Centro Residencial')
                  );
                } else {
                  setUbicacion('Sector Centro Residencial');
                }
              }}
            >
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
          <button 
            type="button" 
            className="reportes-cancel-btn"
            onClick={() => {
              setDetalles('');
              setUbicacion('');
              setNombre('');
              setTelefono('');
              setFeedback(null);
            }}
          >
            CANCELAR
          </button>
          <button 
            type="button" 
            className="reportes-send-btn" 
            disabled={isSubmitting}
            onClick={handleSend}
          >
            {isSubmitting ? 'ENVIANDO...' : 'ENVIAR'}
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

