import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

const formatAccountNumber = (value) => {
  const cleanValue = value.replace(/\D/g, '');
  let formattedValue = '';
  if (cleanValue.length > 0) {
    formattedValue += cleanValue.substring(0, 4);
  }
  if (cleanValue.length > 4) {
    formattedValue += '-' + cleanValue.substring(4, 7);
  }
  if (cleanValue.length > 7) {
    formattedValue += '-' + cleanValue.substring(7, 11);
  }
  return formattedValue;
};

const Register = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  const handleNumeroCuentaChange = (e) => {
    setNumeroCuenta(formatAccountNumber(e.target.value));
  };

  const hasLength = password.length >= 8;
  const hasDigit = /[0-9]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasSpecial = /[@#$%&/]/.test(password);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasLength || !hasDigit || !hasLower || !hasUpper || !hasSpecial) {
      alert('La contraseña no cumple con todos los requisitos solicitados.');
      return;
    }

    if (password !== confirmPassword) {
      alert('Las contraseñas no coinciden.');
      return;
    }

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('http://localhost:3000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        alert('Cuenta creada exitosamente. Ahora puedes iniciar sesión.');
        navigate('/Login');
      } else {
        const errorData = await response.json();
        alert('Error: ' + (errorData.error || 'Ocurrió un problema al crear la cuenta'));
      }
    } catch (error) {
      console.error('Error al registrar:', error);
      alert('Error de conexión con el servidor');
    }
  };

  return (
    <div className="auth-card">
      <img src={logoImg} alt="HidroVida Logo" className="auth-logo" />
      <h2 className="auth-subtitle">Únete a HidroVida y mantente informado sobre<br/>la gestión del agua en tu comunidad</h2>
      
      <p className="auth-required-text" style={{ color: 'white', fontSize: '14px', marginBottom: '15px', fontWeight: 'bold' }}>
        Los campos marcados con * son necesarios para registrarte
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form-group">
          <label htmlFor="nombreCompleto">Nombre completo*</label>
          <input type="text" id="nombreCompleto" name="nombreCompleto" className="auth-input" placeholder="Ej. Juan Perez" autoComplete="name" />
        </div>
        
        <div className="auth-form-group">
          <label htmlFor="numeroCuenta">Número de cuenta*</label>
          <input 
            type="text" 
            id="numeroCuenta" 
            name="numeroCuenta" 
            className="auth-input" 
            placeholder="0000-000-0000" 
            autoComplete="username" 
            value={numeroCuenta}
            onChange={handleNumeroCuentaChange}
            maxLength="13"
          />
        </div>
        
        <div className="auth-form-group">
          <label htmlFor="sectorZona">Sector/Zona*</label>
          <input type="text" id="sectorZona" name="sectorZona" className="auth-input" placeholder="Caserío/calle/número de casa" autoComplete="off" />
        </div>
        
        <div className="auth-form-group">
          <label htmlFor="password">Contraseña*</label>
          <div className="auth-input-wrapper">
            <input 
              id="password"
              name="password"
              type={showPassword ? "text" : "password"} 
              className="auth-input" 
              placeholder="**********" 
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          <div className="auth-hint" style={{ marginTop: '8px', fontSize: '11px', color: '#e0f2fe', lineHeight: '1.4' }}>
            Para proteger tu cuenta de HidroVida, tu contraseña debe tener un mínimo de 8 elementos y debe llevar:
            <ul style={{ paddingLeft: '15px', margin: '4px 0' }}>
              <li>Al menos una mayúscula y una minúscula.</li>
              <li>Al menos un número.</li>
              <li>Un símbolo, ejemplo: @,#,$,!</li>
            </ul>
          </div>
        </div>

        <div className="auth-form-group">
          <label htmlFor="confirmPassword">Confirmar contraseña*</label>
          <div className="auth-input-wrapper">
            <input 
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"} 
              className="auth-input" 
              placeholder="********" 
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button 
              type="button" 
              className="auth-password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <EyeIcon visible={showConfirmPassword} />
            </button>
          </div>
          <span className="auth-hint">Repite tu contraseña.</span>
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
