import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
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

import iconLogin from '../assets/icon-perfil.svg';

import facebookIcon from '../assets/facebook.svg';
import instaIcon from '../assets/insta.svg';

const Layout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cerrar el menú móvil al cambiar de tamaño de pantalla
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Prevenir scroll cuando el menú móvil está abierto
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  // Componente de items de navegación reutilizable
  const NavItems = () => (
    <>
      <NavLink
        to="/Inicio"
        id="nav-inicio"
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
        to="/Monitoreo"
        id="nav-monitoreo"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={isActive ? iconMonitoreoSelected : iconMonitoreo} className="stroke-icon custom-icon" alt="Monitoreo" />
            <span>Monitoreo</span>
          </>
        )}
      </NavLink>

      <NavLink
        to="/Reportes"
        id="nav-reportes"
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
        to="/Alertas"
        id="nav-alertas"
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
        to="/Login"
        id="nav-login"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={iconLogin} className="stroke-icon custom-icon" alt="Iniciar sesión" />
            <span>Iniciar sesión</span>
          </>
        )}
      </NavLink>
    </>
  );

  return (
    <div className="landing-container">
      {/* ==================== NAVBAR ==================== */}
      <nav className="navbar" role="navigation" aria-label="Navegación principal">
        {/* Logo */}
        <div className="nav-block nav-left">
          <div className="logo-icon">
            <img src={logoImg} alt="HidroVida Logo" style={{ width: '230px', height: 'auto' }} />
          </div>
        </div>

        {/* Menú central (desktop) */}
        <div className="nav-block nav-center">
          <NavLink to="/Inicio" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                <img src={isActive ? iconInicioSelected : iconInicio} className="stroke-icon custom-icon" alt="Inicio" />
                <span>Inicio</span>
              </>
            )}
          </NavLink>
          <NavLink to="/Monitoreo" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                <img src={isActive ? iconMonitoreoSelected : iconMonitoreo} className="stroke-icon custom-icon" alt="Monitoreo" />
                <span>Monitoreo</span>
              </>
            )}
          </NavLink>
          <NavLink to="/Reportes" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                <img src={isActive ? iconReporteSelected : iconReporte} className="stroke-icon custom-icon" alt="Reportes" />
                <span>Reportes</span>
              </>
            )}
          </NavLink>
          <NavLink to="/Alertas" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                <img src={isActive ? iconAlertaSelected : iconAlerta} className="stroke-icon custom-icon" alt="Alertas" />
                <span>Alertas</span>
              </>
            )}
          </NavLink>
        </div>

        {/* Login (desktop) */}
        <div className="nav-block nav-right">
          <NavLink to="/Login" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            {({ isActive }) => (
              <>
                <img src={iconLogin} className="stroke-icon custom-icon" alt="Iniciar sesión" />
                <span>Iniciar sesión</span>
              </>
            )}
          </NavLink>
        </div>

        {/* Hamburger Button (mobile) */}
        <button
          className="hamburger-btn"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menú"
          id="hamburger-menu"
        >
          <svg viewBox="0 0 24 24">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </nav>

      {/* ==================== MOBILE NAV OVERLAY ==================== */}
      <div className={`mobile-nav-overlay ${mobileMenuOpen ? 'open' : ''}`}>
        <button
          className="mobile-close-btn"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Cerrar menú"
          id="close-mobile-menu"
        >
          <svg viewBox="0 0 24 24">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <NavItems />
      </div>

      <main className="main-content">
        <Outlet />
      </main>

      {/* ── FOOTER ── */}
      <footer className="ul-footer">
        <div className="ul-footer-inner">

          {/* Columna 1: Marca */}
          <div className="ul-footer-brand">
            <Link to="/Inicio" className="ul-footer-logo">
              <img src={logoBlancoPng} alt="HidroVida logo" style={{ width: '202px', height: 'auto' }} />
            </Link>
            <p className="ul-footer-desc">Comprometidos con la calidad del agua y bienestar de nuestra comunidad</p>
          </div>

          {/* Columna 2: Enlaces rápidos */}
          <div className="ul-footer-col">
            <h5>Enlaces rápidos</h5>
            <ul>
              <li><Link to="/Inicio">Inicio</Link></li>
              <li><Link to="/Monitoreo">Monitoreo</Link></li>
              <li><Link to="/Reportes">Reportes</Link></li>
              <li><Link to="/Alertas">Alertas</Link></li>
            </ul>
          </div>

          {/* Columna 3: Soporte */}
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

          {/* Columna 4: Síguenos */}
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




export default Layout;
