import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logoImg from '../assets/logo_blanco.svg';
import invisibleIcon from '../assets/Invisible.svg';
import successIcon from '../assets/success.svg';
import negativeIcon from '../assets/NEGATIVE.svg';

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

const ValidIcon = () => (
  <img src={successIcon} alt="Válido" style={{ width: '14px', height: '14px', marginRight: '6px', verticalAlign: 'middle' }} />
);

const InvalidIcon = () => (
  <img src={negativeIcon} alt="Inválido" style={{ width: '14px', height: '14px', marginRight: '6px', verticalAlign: 'middle' }} />
);

const formatAccountNumber = (value) => {
  const cleanValue = value.replace(/\D/g, '');
  let formattedValue = '';
  if (cleanValue.length > 0) {
    formattedValue += cleanValue.substring(0, 4);
  }
  if (cleanValue.length > 4) {
    formattedValue += '-' + cleanValue.substring(4, 10);
  }
  if (cleanValue.length > 10) {
    formattedValue += '-' + cleanValue.substring(10, 13);
  }
  if (cleanValue.length > 13) {
    formattedValue += '-' + cleanValue.substring(13, 14);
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
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const clearError = (field) => {
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: false }));
  };
  const handleNumeroCuentaChange = (e) => {
    setNumeroCuenta(formatAccountNumber(e.target.value));
    clearError('numeroCuenta');
  };

  const hasLength = password.length >= 8;
  const hasDigit = /[0-9]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasSpecial = /[@#$%&/]/.test(password);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);
    const newErrors = {};
    if (!formData.get('nombreCompleto')) newErrors.nombreCompleto = true;
    if (!numeroCuenta || numeroCuenta.length !== 17) newErrors.numeroCuenta = true;
    if (!formData.get('sectorZona')) newErrors.sectorZona = true;
    if (!password) newErrors.password = true;
    if (!confirmPassword) newErrors.confirmPassword = true;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    if (!hasLength || !hasDigit || !hasLower || !hasUpper || !hasSpecial) {
      return; // Errores visuales dinámicos ya se muestran
    }

    if (password !== confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Las contraseñas no coinciden.' }));
      return;
    }

    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/register', {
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
      <h2 className="auth-subtitle">Únete a HidroVida y mantente informado sobre<br />la gestión del agua en tu comunidad</h2>

      <p className="auth-required-text" style={{ color: 'white', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
        Los campos marcados con * son necesarios para registrarte
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form-group">
          <label htmlFor="nombreCompleto">Nombre completo<span style={{ color: errors.nombreCompleto ? '#ef4444' : 'inherit' }}>*</span></label>
          <input
            type="text"
            id="nombreCompleto"
            name="nombreCompleto"
            className="auth-input"
            placeholder="Ej. Juan Perez"
            autoComplete="name"
            style={{ borderColor: errors.nombreCompleto ? '#ef4444' : undefined }}
            onChange={() => clearError('nombreCompleto')}
          />
          {errors.nombreCompleto && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>Por favor, rellena este campo.</div>}
        </div>

        <div className="auth-form-group">
          <label htmlFor="numeroCuenta">Número de cuenta<span style={{ color: errors.numeroCuenta ? '#ef4444' : 'inherit' }}>*</span></label>
          <input
            type="text"
            id="numeroCuenta"
            name="numeroCuenta"
            className="auth-input"
            placeholder="0000-000000-000-0"
            autoComplete="username"
            value={numeroCuenta}
            onChange={handleNumeroCuentaChange}
            maxLength="17"
            style={{ borderColor: errors.numeroCuenta ? '#ef4444' : undefined }}
          />
          {errors.numeroCuenta && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>Por favor, ingresa el número de cuenta completo.</div>}
        </div>

        <div className="auth-form-group">
          <label htmlFor="sectorZona">Sector/Zona<span style={{ color: errors.sectorZona ? '#ef4444' : 'inherit' }}>*</span></label>
          <input
            type="text"
            id="sectorZona"
            name="sectorZona"
            className="auth-input"
            placeholder="Caserío/calle/número de casa"
            autoComplete="off"
            style={{ borderColor: errors.sectorZona ? '#ef4444' : undefined }}
            onChange={() => clearError('sectorZona')}
          />
          {errors.sectorZona && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>Por favor, rellena este campo.</div>}
        </div>

        <div className="auth-form-group">
          <label htmlFor="password">Contraseña<span style={{ color: errors.password ? '#ef4444' : 'inherit' }}>*</span></label>
          <div className="auth-input-wrapper">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="auth-input"
              placeholder="********"
              autoComplete="new-password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearError('password'); }}
              style={{ borderColor: (errors.password || (password.length > 0 && (!hasLength || !hasDigit || !hasLower || !hasUpper || !hasSpecial))) ? '#ef4444' : undefined }}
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
            <ul style={{ paddingLeft: '0', listStyleType: 'none', margin: '4px 0' }}>
              <li style={{ color: (password.length > 0 || errors.password) && !(hasLower && hasUpper && hasLength) ? '#ef4444' : 'inherit', marginBottom: '4px' }}>
                {(password.length > 0 || errors.password) && ((hasLower && hasUpper && hasLength) ? <ValidIcon /> : <InvalidIcon />)} -Al menos una mayúscula y una minúscula.
              </li>
              <li style={{ color: (password.length > 0 || errors.password) && !hasDigit ? '#ef4444' : 'inherit', marginBottom: '4px' }}>
                {(password.length > 0 || errors.password) && (hasDigit ? <ValidIcon /> : <InvalidIcon />)} -Al menos un número.
              </li>
              <li style={{ color: (password.length > 0 || errors.password) && !hasSpecial ? '#ef4444' : 'inherit', marginBottom: '4px' }}>
                {(password.length > 0 || errors.password) && (hasSpecial ? <ValidIcon /> : <InvalidIcon />)} -Un símbolo, ejemplo: @,#,$,!
              </li>
            </ul>
          </div>
          {errors.password && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>-Por favor, ingrese una contraseña.</div>}
        </div>

        <div className="auth-form-group">
          <label htmlFor="confirmPassword">Confirmar contraseña<span style={{ color: errors.confirmPassword ? '#ef4444' : 'inherit' }}>*</span></label>
          <div className="auth-input-wrapper">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              className="auth-input"
              placeholder="********"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); clearError('confirmPassword'); }}
              style={{ borderColor: errors.confirmPassword ? '#ef4444' : undefined }}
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
          {errors.confirmPassword && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>{typeof errors.confirmPassword === 'string' ? errors.confirmPassword : 'Por favor, confirma tu contraseña.'}</div>}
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
