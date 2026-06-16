import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import iconInicio from '../assets/Inicio_blanco.svg';
import './Auth.css';

const AuthLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const title = location.pathname.toLowerCase().includes('register') ? 'Crear cuenta' : 'Iniciar sesión';

  return (
    <div className="auth-layout">
      <header className="auth-header">
        <button onClick={() => navigate('/Inicio')} className="auth-home-btn">
          <img src={iconInicio} alt="Inicio" />
          <span>Inicio</span>
        </button>
        <h1 className="auth-title">{title}</h1>
        <div className="auth-header-spacer"></div>
      </header>
      <main className="auth-main">
        <Outlet />
      </main>
    </div>
  );
};

export default AuthLayout;
