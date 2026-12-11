import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { clearAuthSession } from '../utils/authSession';
import logoImg from '../assets/logo_blanco.svg';
import logoBlancoPng from '../assets/logo_blanco.png';

import iconInicio from '../assets/Inicio_blanco.svg';
import iconInicioSelected from '../assets/Component.svg';

import iconMonitoreo from '../assets/icon-gota.svg';
import iconMonitoreoSelected from '../assets/icon-gota_seleccionado.svg';

import iconReporte from '../assets/icon-reporte.svg';
import iconReporteSelected from '../assets/icon-reporte_seleccionado.svg';

import iconAlerta from '../assets/icon-notificacion.svg';
import iconAlertaSelected from '../assets/icon-notificacion_seleccionado.svg';

import iconPerfil from '../assets/icon-perfil.svg';
import iconRecibos from '../assets/Icon-recibo.svg';
import facebookIcon from '../assets/facebook.svg';
import instaIcon from '../assets/insta.svg';

const LayoutUsuarioAU = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  const getDisplayName = () => {
    const raw = currentUser?.nombre || currentUser?.nombre_completo;
    if (!raw) return 'Juan Perez';
    return raw
      .trim()
      .split(/\s+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  };

  const displayName = getDisplayName();

  const handleLogout = () => {
    clearAuthSession();
    setMobileMenuOpen(false);
    navigate('/Login', { replace: true });
  };

  const renderNavItems = () => (
    <>
      <NavLink
        to="/usuario/inicio"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={isActive ? iconInicioSelected : iconInicio} className="stroke-icon custom-icon" alt="Inicio" />
            <span>Inicio</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/usuario/calidad"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={isActive ? iconMonitoreoSelected : iconMonitoreo} className="stroke-icon custom-icon" alt="Calidad" />
            <span>Calidad</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/usuario/reportes"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={isActive ? iconReporteSelected : iconReporte} className="stroke-icon custom-icon" alt="Reportes" />
            <span>Reportes</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/usuario/alertas"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={isActive ? iconAlertaSelected : iconAlerta} className="stroke-icon custom-icon" alt="Alertas" />
            <span>Alertas</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/usuario/recibos"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={iconRecibos} className="stroke-icon custom-icon" alt="Recibos" style={{ filter: isActive ? 'brightness(0) saturate(100%) invert(67%) sepia(31%) saturate(996%) hue-rotate(167deg) brightness(97%) contrast(92%)' : 'none' }} />
            <span>Recibos</span>
          </>
        )}
      </NavLink>
    </>
  );

  return (
    <div className="landing-container">
      <nav className="navbar navbar-au" role="navigation" aria-label="Navegación principal autenticada">
        <div className="navbar-container">
          <div className="nav-block nav-left">
            <div className="logo-icon">
              <Link to="/usuario/inicio">
                <img src={logoImg} alt="HidroVida Logo" style={{ width: '220px', height: 'auto' }} />
              </Link>
            </div>
          </div>

          <div className="nav-block nav-center">
            {renderNavItems()}
          </div>

          <div className="nav-block nav-right auth-nav-right">
            <div className="auth-profile auth-profile-user">
              <img src={iconPerfil} className="auth-profile-avatar" alt="Perfil" />
              <span className="auth-user-name" title={displayName}>{displayName}</span>
            </div>
            <button
              type="button"
              className="btn-logout-nav"
              onClick={handleLogout}
              title="Cerrar sesión"
            >
              Cerrar sesión
            </button>
          </div>

          <button
            className="hamburger-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menú"
          >
            <svg viewBox="0 0 24 24">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </nav>

      <div className={`mobile-nav-overlay ${mobileMenuOpen ? 'open' : ''}`}>
        <button
          className="mobile-close-btn"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Cerrar menú"
        >
          <svg viewBox="0 0 24 24">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        
        <div className="mobile-profile-section" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '14px 0', gap: '6px' }}>
          <img src={iconPerfil} className="auth-profile-avatar" alt="Perfil" style={{ width: '32px', height: '32px' }} />
          <span style={{ color: '#ffffff', fontSize: '15px', fontWeight: '500' }}>{displayName}</span>
        </div>

        {renderNavItems()}

        <button
          type="button"
          className="btn-logout-nav"
          onClick={handleLogout}
          style={{ marginTop: '16px' }}
        >
          Cerrar sesión
        </button>
      </div>

      <main className="main-content">
        <Outlet />
      </main>

    </div>
  );
};

export default LayoutUsuarioAU;
