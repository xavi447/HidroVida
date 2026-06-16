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

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

const Register = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  return (
    <div className="auth-card">
      <img src={logoImg} alt="HidroVida Logo" className="auth-logo" />
      <h2 className="auth-subtitle">Únete a HidroVida y mantente informado sobre<br/>la gestión del agua en tu comunidad</h2>
      
      <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
        <div className="auth-form-group">
          <label>Nombre completo</label>
          <input type="text" className="auth-input" placeholder="Ej. Juan Perez" />
        </div>
        
        <div className="auth-form-group">
          <label>Número de cuenta</label>
          <input type="text" className="auth-input" placeholder="0000-000-0000" />
        </div>
        
        <div className="auth-form-group">
          <label>Sector/Zona</label>
          <input type="text" className="auth-input" placeholder="Caserío/calle/número de casa" />
        </div>
        
        <div className="auth-form-group">
          <label>Contraseña</label>
          <div className="auth-input-wrapper">
            <input 
              type={showPassword ? "text" : "password"} 
              className="auth-input" 
              placeholder="**********" 
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
            />
            <button 
              type="button" 
              className="auth-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          <span className="auth-hint">Tu contraseña debe contener al menos:</span>
          {passwordFocused && (
            <div className="password-requirements">
              <div className="req-item"><CheckIcon /> 8 caracteres</div>
              <div className="req-item"><CheckIcon /> 1 dígito</div>
              <div className="req-item"><CheckIcon /> 1 minúscula a-z</div>
              <div className="req-item"><CheckIcon /> 1 mayúscula a-z</div>
              <div className="req-item"><CheckIcon /> 1 caracter especial (@#$%&/)</div>
            </div>
          )}
        </div>
        
        <button type="submit" className="auth-submit-btn">Crear cuenta</button>
      </form>
      
      <div className="auth-footer">
        ¿Ya tienes cuenta? <Link to="/Login" className="auth-link">Inicia sesión</Link>
      </div>
      
      <Link to="/privacidad" className="auth-privacy">Políticas de privacidad</Link>
    </div>
  );
};

export default Register;
