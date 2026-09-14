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

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleNumeroCuentaChange = (e) => {
    setNumeroCuenta(formatAccountNumber(e.target.value));
    if (error) setError(null);
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!numeroCuenta || !password) {
      setError('Por favor, ingresa tu número de cuenta y contraseña.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numeroCuenta, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Guardar token y datos en localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        // Redirigir según el rol
        if (data.user.rol === 'Administrador') {
          navigate('/admin'); // Redirige al panel de administración en blanco
        } else if (data.user.rol === 'Usuario') {
          navigate('/usuario/inicio'); // Redirige a la pantalla de usuario
        } else {
          // Fallback por si hay otro rol no previsto
          navigate('/Inicio');
        }
      } else {
        // Mostrar mensajes específicos según el código de error del backend
        switch (data.code) {
          case 'ACCOUNT_NOT_FOUND':
            setError('El número de cuenta no está registrado. ¿Tienes una cuenta?');
            break;
          case 'INVALID_CREDENTIALS':
            setError('La contraseña es incorrecta. Por favor, inténtalo de nuevo.');
            break;
          case 'MISSING_ACCOUNT':
            setError('Por favor ingresa tu número de cuenta.');
            break;
          case 'MISSING_PASSWORD':
            setError('Por favor ingresa tu contraseña.');
            break;
          case 'MISSING_FIELDS':
            setError('Por favor ingresa tu número de cuenta y contraseña.');
            break;
          default:
            setError(data.error || 'Ocurrió un error al iniciar sesión.');
        }
      }
    } catch (err) {
      console.error('Error de conexión:', err);
      setError('No se pudo conectar con el servidor. Intenta más tarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <img src={logoImg} alt="HidroVida Logo" className="auth-logo" />
      <h2 className="auth-subtitle">Inicia sesión con tu cuenta de<br/>HidroVida</h2>

      <p className="auth-required-text" style={{ color: 'white', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
        Los campos marcados con * son necesarios para iniciar sesión
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>

        {error && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fca5a5', padding: '10px', borderRadius: '5px', marginBottom: '15px', fontSize: '13px', textAlign: 'center' }}>
            {error}
          </div>
        )}

        <div className="auth-form-group">
          <label htmlFor="numeroCuenta">Número de cuenta<span style={{ color: error ? '#ef4444' : 'inherit' }}>*</span></label>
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
            style={{ borderColor: error ? '#ef4444' : undefined }}
          />
          <span className="auth-hint">Puedes encontrar tu Número de Cuenta en el margen superior izquierdo de tu factura</span>
        </div>

        <div className="auth-form-group">
          <label htmlFor="password">Contraseña<span style={{ color: error ? '#ef4444' : 'inherit' }}>*</span></label>
          <div className="auth-input-wrapper">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="auth-input"
              placeholder="Ingrese su contraseña"
              autoComplete="current-password"
              value={password}
              onChange={handlePasswordChange}
              style={{ borderColor: error ? '#ef4444' : undefined }}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
          <Link to="#" className="auth-forgot">¿Olvidaste tu contraseña?</Link>
        </div>

        <button type="submit" className="auth-submit-btn" disabled={loading}>
          {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
        </button>
      </form>

      <div className="auth-footer">
        ¿No tienes cuenta? <Link to="/Register" className="auth-link">Regístrate</Link>
      </div>

      <Link to="/privacidad" className="auth-privacy">Políticas de privacidad</Link>
    </div>
  );
};

export default Login;
