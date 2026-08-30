import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '../assets/logo_blanco.svg';
import invisibleIcon from '../assets/Invisible.svg';

const EyeIcon = ({ visible }) => (
  visible ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  ) : (
    <img src={invisibleIcon} alt="Mostrar/Ocultar" style={{ width: '20px', height: '20px' }} />
  )
);

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="auth-card">
      <img src={logoImg} alt="HidroVida Logo" className="auth-logo" />
      <h2 className="auth-subtitle">Inicia sesión con tu cuenta de<br/>HidroVida</h2>
      
      <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
        <div className="auth-form-group">
          <label htmlFor="numeroCuenta">Número de cuenta</label>
          <input type="text" id="numeroCuenta" name="numeroCuenta" className="auth-input" placeholder="0000-000-0000" autoComplete="username" />
          <span className="auth-hint">Puedes encontrar tu Número de Cuenta en el margen superior izquierdo de tu factura</span>
        </div>
        
        <div className="auth-form-group">
          <label htmlFor="password">Contraseña</label>
          <div className="auth-input-wrapper">
            <input 
              id="password"
              name="password"
              type={showPassword ? "text" : "password"} 
              className="auth-input" 
              placeholder="Ingrese su contraseña" 
              autoComplete="current-password"
            />
            <button 
              type="button" 
              className="auth-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          <Link to="#" className="auth-forgot">¿Olvidastes tu contraseña?</Link>
        </div>
        
        <button type="submit" className="auth-submit-btn">Iniciar sesión</button>
      </form>
      
      <div className="auth-footer">
        ¿No tienes cuenta? <Link to="/Register" className="auth-link">Registrate</Link>
      </div>
      
      <Link to="/privacidad" className="auth-privacy">Políticas de privacidad</Link>
    </div>
  );
};

export default Login;
