import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import logoImg from '../../assets/logo_blanco.svg';

import iconInicio from '../../assets/Inicio_blanco.svg';
import iconInicioSelected from '../../assets/Component.svg';

import iconMonitoreo from '../../assets/icon-gota.svg';
import iconMonitoreoSelected from '../../assets/icon-gota_seleccionado.svg';

import iconReporte from '../../assets/icon-reporte.svg';
import iconReporteSelected from '../../assets/icon-reporte_seleccionado.svg';

import iconAlerta from '../../assets/icon-notificacion.svg';
import iconAlertaSelected from '../../assets/icon-notificacion_seleccionado.svg';

import iconPanel from '../../assets/Vector admin sin seleccionar (4).svg';
import iconPanelSelected from '../../assets/ion_speedometer.svg';
import iconPerfil from '../../assets/icon-perfil.svg';
import iconSalir from '../../assets/Salir.svg';

const AdminNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  // En un entorno real, leeríamos esto del contexto de autenticación
  const adminName = "Usuario/A"; 
  const adminRole = "Administrador";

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
    // T-002: limpiar el almacenamiento local y redirigir a /login
    localStorage.clear();
    setMobileMenuOpen(false);
    navigate('/Login');
  };

  const renderNavItems = () => (
    <>
      <NavLink
        to="#"
        className="nav-item"
        onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }}
      >
        <img src={iconInicio} className="stroke-icon custom-icon" alt="Inicio" />
        <span style={{ color: '#ffffff' }}>Inicio</span>
      </NavLink>

      <NavLink
        to="#"
        className="nav-item"
        onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }}
      >
        <img src={iconMonitoreo} className="stroke-icon custom-icon" alt="Calidad" />
        <span style={{ color: '#ffffff' }}>Calidad</span>
      </NavLink>

      <NavLink
        to="#"
        className="nav-item"
        onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }}
      >
        <img src={iconReporte} className="stroke-icon custom-icon" alt="Reportes" />
        <span style={{ color: '#ffffff' }}>Reportes</span>
      </NavLink>

      <NavLink
        to="#"
        className="nav-item"
        onClick={(e) => { e.preventDefault(); setMobileMenuOpen(false); }}
      >
        <img src={iconAlerta} className="stroke-icon custom-icon" alt="Alertas" />
        <span style={{ color: '#ffffff' }}>Alertas</span>
      </NavLink>

      <NavLink
        to="/admin/panel"
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        {({ isActive }) => (
          <>
            <img src={isActive ? iconPanelSelected : iconPanel} className="stroke-icon custom-icon" alt="Panel Admin" />
            <span>Panel Admin</span>
          </>
        )}
      </NavLink>
    </>
  );

  return (
    <>
      <nav className="navbar navbar-au" role="navigation" aria-label="Navegación principal administrativa">
        <div className="navbar-container">
          <div className="nav-block nav-left">
            <div className="logo-icon">
              <Link to="/admin/panel">
                <img src={logoImg} alt="HidroVida Logo" style={{ width: '220px', height: 'auto' }} />
              </Link>
            </div>
          </div>

          <div className="nav-block nav-center" style={{ gap: '20px' }}>
            {renderNavItems()}
          </div>

          <div className="nav-block nav-right auth-nav-right">
            <div className="auth-profile">
              <img src={iconPerfil} className="stroke-icon custom-icon" alt="Perfil" />
              <div className="auth-profile-text">
                <span className="welcome-text">{adminRole}</span>
                <span className="user-name" style={{ fontSize: '12px' }}>({adminName})</span>
              </div>
            </div>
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
        
        <div className="mobile-profile-section">
          <img src={iconPerfil} className="stroke-icon custom-icon" alt="Perfil" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span>{adminRole}</span>
            <span style={{ fontSize: '14px', fontWeight: '400' }}>({adminName})</span>
          </div>
        </div>

        {renderNavItems()}

        <button onClick={handleLogout} className="nav-item btn-logout-mobile">
          <img src={iconSalir} className="stroke-icon custom-icon" alt="Salir" style={{ width: '26px', height: '26px' }} />
          <span style={{ color: '#e74c3c' }}>Salir</span>
        </button>
      </div>
    </>
  );
};

export default AdminNavbar;
