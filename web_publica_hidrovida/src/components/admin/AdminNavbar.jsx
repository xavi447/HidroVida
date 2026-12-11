import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { clearAuthSession } from '../../utils/authSession';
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

const AdminNavbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch {
      return null;
    }
  });

  const getAdminDisplayName = () => {
    const raw = currentUser?.nombre || currentUser?.nombre_completo;
    if (!raw) return 'Usuario';
    const first = raw.trim().split(/\s+/)[0];
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  };

  const adminName = getAdminDisplayName();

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
    clearAuthSession();
    setMobileMenuOpen(false);
    navigate('/Login', { replace: true });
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
        to="/admin/panel?tab=reportes"
        className="nav-item"
        onClick={() => setMobileMenuOpen(false)}
      >
        <img src={iconReporte} className="stroke-icon custom-icon" alt="Reportes" />
        <span style={{ color: '#ffffff' }}>Reportes</span>
      </NavLink>

      <NavLink
        to="/admin/panel?tab=alertas"
        className="nav-item"
        onClick={() => setMobileMenuOpen(false)}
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
            <div className="auth-profile auth-profile-admin">
              <img src={iconPerfil} className="auth-profile-avatar" alt="Perfil Administrador" />
              <div className="auth-admin-text">
                <span className="auth-admin-role">Administrador</span>
                <span className="auth-admin-name">{adminName}</span>
              </div>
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
        
        <div className="mobile-profile-section" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 15px' }}>
          <img src={iconPerfil} className="auth-profile-avatar" alt="Perfil" style={{ width: '34px', height: '34px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: '1.25' }}>
            <span style={{ fontSize: '15px', color: '#ffffff', fontWeight: '500' }}>Administrador</span>
            <span style={{ fontSize: '15px', color: '#ffffff', fontWeight: '500' }}>{adminName}</span>
          </div>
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
    </>
  );
};

export default AdminNavbar;
