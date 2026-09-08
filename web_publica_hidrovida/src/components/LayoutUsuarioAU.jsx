import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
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
import iconRecibos from '../assets/recibo.svg';
import iconSalir from '../assets/Salir.svg';
import facebookIcon from '../assets/facebook.svg';
import instaIcon from '../assets/insta.svg';



const LayoutUsuarioAU = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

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

  const handleLogout = () => {
    setMobileMenuOpen(false);
    navigate('/');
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
        <img src={iconRecibos} className="stroke-icon custom-icon" alt="Recibos" style={{ width: '36px', height: '36px' }} />
        <span>Recibos</span>
      </NavLink>
    </>
  );

  return (
    <div className="landing-container">
      <nav className="navbar" role="navigation" aria-label="Navegación principal autenticada">
        <div className="nav-block nav-left">
          <div className="logo-icon">
            <Link to="/usuario/inicio">
              <img src={logoImg} alt="HidroVida Logo" style={{ width: '230px', height: 'auto' }} />
            </Link>
          </div>
        </div>

        <div className="nav-block nav-center">
          {renderNavItems()}
        </div>

        <div className="nav-block nav-right auth-nav-right">
          <NavLink to="/usuario/perfil" className={({ isActive }) => `nav-item auth-profile ${isActive ? 'active' : ''}`}>
            <img src={iconPerfil} className="stroke-icon custom-icon" alt="Perfil" style={{ width: '28px', height: '28px' }} />
            <div className="auth-profile-text">
              <span className="welcome-text">Bienvenido</span>
              <span className="user-name">Usuario/A</span>
            </div>
          </NavLink>

          <button onClick={handleLogout} className="nav-item btn-logout">
            <img src={iconSalir} className="stroke-icon custom-icon" alt="Salir" style={{ width: '36px', height: '36px' }} />
            <span style={{ color: '#e74c3c' }}>Salir</span>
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
        
        <div className="mobile-profile-section">
          <img src={iconPerfil} className="stroke-icon custom-icon" alt="Perfil" />
          <span>Bienvenido, Usuario/A</span>
        </div>

        {renderNavItems()}

        <button onClick={handleLogout} className="nav-item btn-logout-mobile">
          <img src={iconSalir} className="stroke-icon custom-icon" alt="Salir" style={{ width: '26px', height: '26px' }} />
          <span style={{ color: '#e74c3c' }}>Salir</span>
        </button>
      </div>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="ul-footer">
        <div className="ul-footer-inner">
          <div className="ul-footer-brand">
            <Link to="/usuario/inicio" className="ul-footer-logo">
              <img src={logoBlancoPng} alt="HidroVida logo" style={{ width: '202px', height: 'auto' }} />
            </Link>
            <p className="ul-footer-desc">Comprometidos con la calidad del agua y bienestar de nuestra comunidad</p>
          </div>

          <div className="ul-footer-col">
            <h5>Enlaces rápidos</h5>
            <ul>
              <li><Link to="/usuario/inicio">Inicio</Link></li>
              <li><Link to="/usuario/calidad">Calidad</Link></li>
              <li><Link to="/usuario/reportes">Reportes</Link></li>
              <li><Link to="/usuario/alertas">Alertas</Link></li>
            </ul>
          </div>

          <div className="ul-footer-col">
            <h5>Soporte</h5>
            <ul>
              <li><a href="#">Centro de ayuda</a></li>
              <li><a href="#">Preguntas frecuentes</a></li>
              <li><a href="#">Contacto</a></li>
              <li><a href="#">Términos de uso</a></li>
              <li><a href="#">Políticas de privacidad</a></li>
            </ul>
          </div>

          <div className="ul-footer-col">
            <h5>Síguenos</h5>
            <div className="ul-social-links">
              <a href="#" className="ul-social-link">
                <img src={facebookIcon} alt="Facebook" />
                <span>HidroVida.sv</span>
              </a>
              <a href="#" className="ul-social-link">
                <img src={instaIcon} alt="Instagram" />
                <span>@hidrovida.sv</span>
              </a>
            </div>
          </div>
        </div>
        <div className="ul-copyright">© 2026 HidroVida. Todos los derechos reservados.</div>
      </footer>
    </div>
  );
}

export default LayoutUsuarioAU;
