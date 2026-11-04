import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import aguaSuciaIcon from '../assets/iconos_reporte/agua_sucia.svg';
import sinAguaIcon from '../assets/iconos_reporte/sin_agua.svg';
import malOlorIcon from '../assets/iconos_reporte/mal_olor.svg';
import tuberiaRotaIcon from '../assets/iconos_reporte/tuberia_rota.svg';

const Reportes = () => {
  const navigate = useNavigate();
  const location = useLocation();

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

  // TRAMPA: en la vista pública /Reportes SIEMPRE redirige a iniciar sesión al dar ENVIAR.
  // Solo un usuario regular autenticado dentro de /usuario/reportes puede enviar reportes reales.
  const isRegisteredUser = () => {
    try {
      const path = (location.pathname || window.location.pathname || '').toLowerCase();
      // Si está en la vista pública (/Reportes), no se permite enviar: redirige a /Login
      if (!path.startsWith('/usuario')) {
        return false;
      }
      // Si está en la ruta privada (/usuario/reportes), debe tener sesión activa
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      if (!token || !userStr) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };

  const esRutaPublica = () => !isRegisteredUser();

  useEffect(() => {
    // Restaurar borrador si el usuario fue redirigido previamente a registrarse
    try {
      const savedDraft = sessionStorage.getItem('pending_report');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed.categoria) setCategoria(parsed.categoria);
        if (parsed.detalles) setDetalles(parsed.detalles);
        if (parsed.ubicacion) setUbicacion(parsed.ubicacion);
        if (parsed.nombre) setNombre(parsed.nombre);
        if (parsed.telefono) setTelefono(parsed.telefono.replace(/\D/g, ''));
        sessionStorage.removeItem('pending_report');
      }
    } catch {
      // Ignorar errores al leer sessionStorage
    }

    // Si está en /usuario/ y tiene sesión, auto-completar su nombre
    try {
      const userStr = localStorage.getItem('user');
      if (userStr && location.pathname.toLowerCase().startsWith('/usuario')) {
        const u = JSON.parse(userStr);
        if (u?.nombre) {
          setNombre(u.nombre);
        }
      }
    } catch {
      // Ignorar errores al leer localStorage
    }
  }, [location.pathname]);

  // Formatea el teléfono en formato nacional: XXXX-XXXX (ej. 7457-9875)
  const formatPhoneNumber = (value) => {
    const clean = value.replace(/\D/g, '').slice(0, 8);
    if (clean.length > 4) {
      return `${clean.slice(0, 4)}-${clean.slice(4)}`;
    }
    return clean;
  };

  const handleTelefonoChange = (e) => {
    const formatted = formatPhoneNumber(e.target.value);
    setTelefono(formatted);
  };

  const handleTelefonoKeyDown = (e) => {
    // Permitir teclas de navegación y edición del teclado
    const allowedKeys = [
      'Backspace', 'Tab', 'Enter', 'Delete',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End'
    ];
    if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) {
      return;
    }
    // Permitir dígitos numéricos (0-9) y el guión '-'
    if (!/^[0-9-]$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleTelefonoPaste = (e) => {
    e.preventDefault();
    const paste = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    const formatted = formatPhoneNumber(paste);
    setTelefono(formatted);
  };

  // Función trampa: redirige inmediatamente a la ventana de iniciar sesión
  const trapAndRedirectToLogin = () => {
    try {
      sessionStorage.setItem('pending_report', JSON.stringify({
        categoria,
        detalles,
        ubicacion,
        nombre,
        telefono
      }));
    } catch { /* ignore */ }

    // Redirección inmediata a /Login
    navigate('/Login');
    // Fallback asegurado
    setTimeout(() => {
      if (!window.location.pathname.toLowerCase().includes('login')) {
        window.location.href = '/Login';
      }
    }, 50);
  };

  const handleSend = async () => {
    setFeedback(null);

    // ── TRAMPA: Usuario no registrado o en vista pública → enviar a iniciar sesión ──
    if (!isRegisteredUser()) {
      trapAndRedirectToLogin();
      return;
    }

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
      const headers = { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        trapAndRedirectToLogin();
        return;
      }

      if (res.ok) {
        setFeedback({ type: 'success', message: '¡Tu reporte ha sido enviado y registrado exitosamente en el sistema!' });
        setDetalles('');
        setUbicacion('');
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
              inputMode="numeric"
              className="reportes-input-text"
              placeholder="7457-9875"
              value={telefono}
              onChange={handleTelefonoChange}
              onKeyDown={handleTelefonoKeyDown}
              onPaste={handleTelefonoPaste}
              maxLength={9}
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
              setTelefono('');
              try {
                const userStr = localStorage.getItem('user');
                if (userStr && location.pathname.toLowerCase().startsWith('/usuario')) {
                  const u = JSON.parse(userStr);
                  setNombre(u?.nombre || '');
                } else {
                  setNombre('');
                }
              } catch {
                setNombre('');
              }
              setFeedback(null);
            }}
          >
            CANCELAR
          </button>
          <button 
            type="button" 
            className="reportes-send-btn" 
            disabled={isSubmitting}
            onClick={() => {
              // ── TRAMPA: si no es usuario registrado en /usuario/reportes, redirigir a Login ──
              if (!isRegisteredUser()) {
                trapAndRedirectToLogin();
                return;
              }
              handleSend();
            }}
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
