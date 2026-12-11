import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import logoImg from '../assets/logo_blanco.svg';
import invisibleIcon from '../assets/Invisible.svg';
import successIcon from '../assets/cuida_check-circle-outline.svg';
import errorIcon from '../assets/ix_error.svg';
import wifiOffIcon from '../assets/bx_wifi-off.svg';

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
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [numeroCuenta, setNumeroCuenta] = useState(location.state?.numeroCuenta || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showGeneralError, setShowGeneralError] = useState(false);
  const [showConnectionError, setShowConnectionError] = useState(false);
  const [lastSubmittedData, setLastSubmittedData] = useState(null);

  const handleNumeroCuentaChange = (e) => {
    setNumeroCuenta(formatAccountNumber(e.target.value));
    if (error) setError(null);
    if (errors.numeroCuenta) setErrors(prev => ({ ...prev, numeroCuenta: false }));
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (error) setError(null);
    if (errors.password) setErrors(prev => ({ ...prev, password: false }));
  };

  const sendLogin = async (credentials) => {
    if (!navigator.onLine) {
      setShowConnectionError(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });

      const data = await response.json();

      if (response.ok) {
        // Guardar token y datos en localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        setShowSuccess(true);
        setTimeout(() => {
          const pendingReport = sessionStorage.getItem('pending_report') || localStorage.getItem('pendingReport');
          if (pendingReport && data.user.rol === 'Usuario') {
            navigate('/usuario/reportes');
            return;
          }
          // Redirigir según el rol
          if (data.user.rol === 'Administrador') {
            navigate('/admin/panel'); // Redirige al panel de administración
          } else if (data.user.rol === 'Usuario') {
            navigate('/usuario/inicio'); // Redirige a la pantalla de usuario
          } else {
            // Fallback por si hay otro rol no previsto
            navigate('/Inicio');
          }
        }, 2000);
      } else {
        // Mostrar mensajes específicos según el código de error del backend
        switch (data.code) {
          case 'ACCOUNT_NOT_FOUND':
            setErrors(prev => ({ ...prev, numeroCuenta: 'La cuenta ingresada no está registrada. Verifica el número de cuenta o regístrate para continuar.' }));
            break;
          case 'INVALID_CREDENTIALS':
            setErrors(prev => ({ ...prev, password: 'La contraseña ingresada es incorrecta. Inténtalo nuevamente.' }));
            break;
          case 'MISSING_ACCOUNT':
            setErrors(prev => ({ ...prev, numeroCuenta: 'Por favor, completa los campos obligatorios.' }));
            break;
          case 'MISSING_PASSWORD':
            setErrors(prev => ({ ...prev, password: 'Por favor, completa los campos obligatorios.' }));
            break;
          case 'MISSING_FIELDS':
            setErrors({ numeroCuenta: 'Por favor, completa los campos obligatorios.', password: 'Por favor, completa los campos obligatorios.' });
            break;
          case 'ACCOUNT_INACTIVE':
            setError(data.error || 'Tu cuenta ha sido desactivada. Comunícate con la administración.');
            break;
          default:
            setShowGeneralError(true);
        }
      }
    } catch (err) {
      console.error('Error de conexión:', err);
      setShowConnectionError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedPassword = password.trim();

    const newErrors = {};
    if (!numeroCuenta) newErrors.numeroCuenta = 'Por favor, rellena este campo.';
    if (!trimmedPassword) newErrors.password = 'Por favor, ingrese su contraseña.';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    const credentials = { numeroCuenta, password: trimmedPassword };
    setLastSubmittedData(credentials);
    await sendLogin(credentials);
  };

  const handleRetry = async () => {
    setShowConnectionError(false);
    if (!navigator.onLine) {
      return;
    }
    if (lastSubmittedData) {
      await sendLogin(lastSubmittedData);
    }
  };

  return (
    <div className="auth-card">
      <img src={logoImg} alt="HidroVida Logo" className="auth-logo" />
      <h2 className="auth-subtitle">Inicia sesión con tu cuenta de<br />HidroVida</h2>

      {showConnectionError ? (
        <div style={{
          backgroundColor: '#fffbeb',
          border: '2px solid #fcd34d',
          borderRadius: '12px',
          padding: '60px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          marginBottom: '20px'
        }}>
          <img src={wifiOffIcon} alt="Error de conexión" style={{ width: '70px', height: '70px', margin: '0 auto 20px' }} />

          <h3 style={{
            color: '#1f2937',
            fontSize: '22px',
            fontWeight: 'bold',
            margin: '0 0 16px 0',
            textAlign: 'center'
          }}>
            No pudimos iniciar sesión.
          </h3>

          <p style={{
            color: '#b45309',
            fontSize: '15px',
            fontWeight: 'bold',
            margin: '0 0 30px 0',
            textAlign: 'center'
          }}>
            Verifica tu conexión e inténtalo nuevamente.
          </p>

          <button
            type="button"
            onClick={handleRetry}
            style={{
              backgroundColor: '#1F5E88',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '12px 24px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = '#164a6d'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#1F5E88'}
          >
            Intentar nuevamente
          </button>
        </div>
      ) : showGeneralError ? (
        <div style={{
          backgroundColor: '#fef2f2',
          border: '2px solid #fca5a5',
          borderRadius: '12px',
          padding: '60px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          marginBottom: '20px'
        }}>
          <img
            src={errorIcon}
            alt="Error"
            style={{ width: '70px', height: '70px', margin: '0 auto 20px' }}
          />

          <h3 style={{
            color: '#1f2937',
            fontSize: '22px',
            fontWeight: 'bold',
            margin: '0 0 16px 0',
            textAlign: 'center'
          }}>
            No pudimos iniciar sesión.
          </h3>

          <p style={{
            color: '#991b1b',
            fontSize: '15px',
            fontWeight: 'bold',
            margin: '0 0 30px 0',
            textAlign: 'center'
          }}>
            Inténtalo nuevamente.
          </p>

          <button
            type="button"
            onClick={() => setShowGeneralError(false)}
            style={{
              backgroundColor: '#1F5E88',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '12px 24px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = '#164a6d'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#1F5E88'}
          >
            Intentar nuevamente
          </button>
        </div>
      ) : (
        <>
          <p className="auth-required-text" style={{ color: 'white', fontSize: '16px', marginBottom: '15px', fontWeight: 'bold' }}>
            Los campos marcados con * son necesarios para iniciar sesión
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>

            {error && (
              <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fca5a5', padding: '10px', borderRadius: '5px', marginBottom: '15px', fontSize: '13px', textAlign: 'center' }}>
                {error}
              </div>
            )}

            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ visibility: showSuccess ? 'hidden' : 'visible', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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
                    style={{ border: errors.numeroCuenta ? '1px solid #ef4444' : undefined }}
                  />
                  <span className="auth-hint">Puedes encontrar tu Número de Cuenta en el margen superior izquierdo de tu factura</span>
                  {errors.numeroCuenta && <div style={{ color: '#ef4444', fontSize: '13px', marginTop: '2px' }}>{errors.numeroCuenta}</div>}
                </div>

                <div className="auth-form-group">
                  <label htmlFor="password">Contraseña<span style={{ color: errors.password ? '#ef4444' : 'inherit' }}>*</span></label>
                  <div className="auth-input-wrapper">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      className="auth-input"
                      placeholder="Ingrese su contraseña"
                      autoComplete="current-password"
                      maxLength="20"
                      value={password}
                      onChange={(e) => {
                        e.target.value = e.target.value.trimStart();
                        handlePasswordChange(e);
                      }}
                      style={{ border: errors.password ? '1px solid #ef4444' : undefined }}
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      <EyeIcon visible={showPassword} />
                    </button>
                  </div>
                  {errors.password && <div style={{ color: '#ef4444', fontSize: '13px', marginTop: '2px', marginBottom: '8px' }}>{errors.password}</div>}
                </div>
              </div>

              {showSuccess && (
                <div style={{
                  position: 'absolute',
                  top: 0, left: 0, right: 0, bottom: 0,
                  backgroundColor: '#f0fdf4',
                  border: '2px solid #22c55e',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px'
                }}>
                  <div style={{
                    width: '40px', height: '40px',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img src={successIcon} alt="Éxito" style={{ width: '24px', height: '24px' }} />
                  </div>
                  <span style={{ color: '#16a34a', fontWeight: 'bold', fontSize: '22px' }}>
                    ¡Inicio de sesión exitoso!
                  </span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-10px' }}>
              <Link to="#" className="auth-forgot" style={{ margin: 0 }}>¿Olvidaste tu contraseña?</Link>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="auth-footer">
            ¿No tienes cuenta? <Link to="/Register" className="auth-link">Regístrate</Link>
          </div>
        </>
      )}

      <Link to="/privacidad" className="auth-privacy">Políticas de privacidad</Link>
    </div>
  );
};

export default Login;
