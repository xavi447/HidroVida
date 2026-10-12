import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { checkAccountExists } from '../utils/accountValidation';
import logoImg from '../assets/logo_blanco.svg';
import invisibleIcon from '../assets/Invisible.svg';
import successIcon from '../assets/cuida_check-circle-outline.svg';
import negativeIcon from '../assets/NEGATIVE.svg';
import alvertenciaIcon from '../assets/Alvertencia.svg';
import returnIcon from '../assets/akar-icons_arrow-back-thick-fill.svg';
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
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [sectorZona, setSectorZona] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [accountError, setAccountError] = useState('');
  const [isAccountValid, setIsAccountValid] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showGeneralErrorModal, setShowGeneralErrorModal] = useState(false);
  const [showConnectionErrorModal, setShowConnectionErrorModal] = useState(false);
  const [lastSubmittedData, setLastSubmittedData] = useState(null); // Para el botón de retry
  const navigate = useNavigate();

  const clearError = (field) => {
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: false }));
  };
  const handleNumeroCuentaChange = (e) => {
    setNumeroCuenta(formatAccountNumber(e.target.value));
    clearError('numeroCuenta');
    if (accountError) setAccountError('');
    setIsAccountValid(false);
  };

  const handleNumeroCuentaBlur = async () => {
    if (numeroCuenta.length > 0) {
      const result = await checkAccountExists(numeroCuenta);
      if (!result.exists) {
        setAccountError(result.message);
        setIsAccountValid(false);
      } else {
        setAccountError('');
        setIsAccountValid(true);
      }
    }
  };

  const handleNombreCompletoChange = (e) => {
    let val = e.target.value
      .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '') // solo letras y espacios
      .replace(/\s{2,}/g, ' ')                              // no doble espacio
      .trimStart();                                          // no espacio al inicio
    // Limitar a máximo 4 palabras
    const words = val.split(' ');
    if (words.length > 4) {
      val = words.slice(0, 4).join(' ');
    }
    setNombreCompleto(val);
    clearError('nombreCompleto');
  };

  const handleSectorZonaChange = (e) => {
    const val = e.target.value.trimStart();
    setSectorZona(val);
    clearError('sectorZona');
  };

  const hasLength = password.length >= 8 && password.length <= 20;
  const hasDigit = /[0-9]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasSpecial = /[@#$%&/!*.]/.test(password);

  // Función central que envía los datos al servidor
  const sendRegistration = async (data) => {
    if (!navigator.onLine) {
      setShowConnectionErrorModal(true);
      return;
    }

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        setShowSuccessModal(true);
      } else {
        const errorData = await response.json();
        // Manejar según el código estructurado del backend
        switch (errorData.code) {
          case 'ACCOUNT_ALREADY_REGISTERED':
            setShowDuplicateModal(true);
            setErrors(prev => ({ ...prev, numeroCuenta: true }));
            break;
          case 'ACCOUNT_NOT_FOUND':
            setErrors(prev => ({ ...prev, numeroCuenta: 'Este número de cuenta no existe. Verifica los datos ingresados.' }));
            break;
          case 'INVALID_ZONE':
            setErrors(prev => ({ ...prev, sectorZona: errorData.message }));
            break;
          case 'WEAK_PASSWORD':
            setErrors(prev => ({ ...prev, password: errorData.message }));
            break;
          case 'PASSWORD_MISMATCH':
            setErrors(prev => ({ ...prev, confirmPassword: errorData.message }));
            break;
          case 'MISSING_FIELDS':
            setErrors(prev => ({ ...prev, nombreCompleto: true, numeroCuenta: true, sectorZona: true, password: true }));
            break;
          case 'TOO_MANY_REQUESTS':
            setShowGeneralErrorModal(true);
            break;
          default:
            setShowGeneralErrorModal(true);
        }
      }
    } catch (error) {
      console.error('Error al registrar:', error);
      setShowConnectionErrorModal(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = {
      nombreCompleto: nombreCompleto.trim(),
      numeroCuenta: numeroCuenta,
      sectorZona: sectorZona.trim(),
      password: password.trim(),
      confirmPassword: confirmPassword.trim()
    };

    const newErrors = {};
    if (!data.nombreCompleto) newErrors.nombreCompleto = true;
    // Documentación del formato esperado:
    // El formato exacto es "XXXX-XXXXXX-XXX-X" (ej. 0000-000000-000-0)
    // Se valida mediante la siguiente expresión regular:
    const accountRegex = /^\d{4}-\d{6}-\d{3}-\d{1}$/;
    if (!data.numeroCuenta || !accountRegex.test(data.numeroCuenta)) {
      newErrors.numeroCuenta = true;
    }
    if (!data.sectorZona) newErrors.sectorZona = true;
    if (!data.password) newErrors.password = true;
    if (!data.confirmPassword) newErrors.confirmPassword = true;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    if (!isAccountValid) {
      const result = await checkAccountExists(numeroCuenta);
      if (!result.exists) {
        setAccountError(result.message);
        return;
      } else {
        setIsAccountValid(true);
      }
    }

    if (!hasLength || !hasDigit || !hasLower || !hasUpper || !hasSpecial) return;

    if (data.password !== data.confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Las contraseñas no coinciden.' }));
      return;
    }

    setLastSubmittedData(data); // guardar para retry
    await sendRegistration(data);
  };

  // Retry: al pulsar intentar nuevamente, se cierra el modal de no conexión y se conservan los campos
  const handleRetry = async () => {
    setShowConnectionErrorModal(false);
    if (!navigator.onLine) {
      return;
    }
    if (lastSubmittedData) {
      await sendRegistration(lastSubmittedData);
    }
  };

  return (
    <div className="auth-card" style={{ position: 'relative' }}>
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
            value={nombreCompleto}
            style={{ borderColor: errors.nombreCompleto ? '#ef4444' : undefined }}
            onChange={handleNombreCompletoChange}
          />
          {errors.nombreCompleto && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>Por favor, rellena este campo.</div>}
        </div>

        <div className="auth-form-group">
          <label htmlFor="numeroCuenta">Número de cuenta<span style={{ color: (errors.numeroCuenta || accountError) ? '#ef4444' : 'inherit' }}>*</span></label>
          <input
            type="text"
            id="numeroCuenta"
            name="numeroCuenta"
            className={`auth-input ${(errors.numeroCuenta || accountError) ? 'input-error' : ''}`}
            placeholder="0000-000000-000-0"
            autoComplete="username"
            value={numeroCuenta}
            onChange={handleNumeroCuentaChange}
            onBlur={handleNumeroCuentaBlur}
            maxLength="17"
          />
          <div className="auth-error-container">
            {errors.numeroCuenta && !accountError && <p className="auth-error-message">Por favor, ingresa el número de cuenta completo.</p>}
            {accountError && <p className="auth-error-message">{accountError}</p>}
          </div>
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
            value={sectorZona}
            style={{ borderColor: errors.sectorZona ? '#ef4444' : undefined }}
            onChange={handleSectorZonaChange}
          />
          {errors.sectorZona && <div style={{ color: '#ef4444', fontSize: '11px', marginTop: '4px' }}>{typeof errors.sectorZona === 'string' ? errors.sectorZona : 'Por favor, rellena este campo.'}</div>}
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
              maxLength="20"
              value={password}
              onChange={(e) => {
                e.target.value = e.target.value.trimStart();
                setPassword(e.target.value);
                clearError('password');
              }}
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
            Para proteger tu cuenta de HidroVida, tu contraseña debe llevar:
            <ul style={{ paddingLeft: '0', listStyleType: 'none', margin: '4px 0' }}>
              <li style={{ color: (hasLower && hasUpper) ? '#22c55e' : (password.length > 0 || errors.password ? '#ef4444' : 'inherit'), marginBottom: '4px' }}>
                {(hasLower && hasUpper) ? <ValidIcon /> : <InvalidIcon />} Al menos una mayúscula y una minúscula.
              </li>
              <li style={{ color: hasDigit ? '#22c55e' : (password.length > 0 || errors.password ? '#ef4444' : 'inherit'), marginBottom: '4px' }}>
                {hasDigit ? <ValidIcon /> : <InvalidIcon />} Al menos un número.
              </li>
              <li style={{ color: hasSpecial ? '#22c55e' : (password.length > 0 || errors.password ? '#ef4444' : 'inherit'), marginBottom: '4px' }}>
                {hasSpecial ? <ValidIcon /> : <InvalidIcon />} Un símbolo, ejemplo: @,#,$,!
              </li>
              <li style={{ color: hasLength ? '#22c55e' : (password.length > 0 || errors.password ? '#ef4444' : 'inherit'), marginBottom: '4px' }}>
                {hasLength ? <ValidIcon /> : <InvalidIcon />} Mínimo 8 caracteres.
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
              maxLength="20"
              value={confirmPassword}
              onChange={(e) => {
                e.target.value = e.target.value.trimStart();
                setConfirmPassword(e.target.value);
                clearError('confirmPassword');
              }}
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

      {showSuccessModal && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}>
          <div style={{
            backgroundColor: '#f0fdf4',
            border: '2px solid #22c55e',
            borderRadius: '12px',
            padding: '60px 40px',
            width: '100%',
            maxWidth: '665px',
            textAlign: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{
              color: '#1f2937',
              fontSize: '26px',
              fontWeight: 'bold',
              margin: '0 0 24px 0',
              lineHeight: '1.3'
            }}>
              ¡Tu cuenta ha sido creada<br />de manera exitosa!
            </h3>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              margin: '0 0 32px 0'
            }}>
              <img src={successIcon} alt="Éxito" style={{ width: '32px', height: '32px' }} />
              <span style={{
                color: '#16a34a',
                fontWeight: 'bold',
                fontSize: '16px',
                textAlign: 'left',
                lineHeight: '1.3'
              }}>
                Ya puedes iniciar sesión para<br />acceder a tu cuenta.
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/Login', { state: { numeroCuenta } })}
              style={{
                backgroundColor: '#1e6091',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 40px',
                fontSize: '18px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto'
              }}
            >
              Iniciar sesión
            </button>
          </div>
        </div>
      )}

      {showDuplicateModal && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}>
          <div style={{
            backgroundColor: '#fef2f2',
            border: '2px solid #ef4444',
            borderRadius: '12px',
            padding: '60px 40px',
            width: '100%',
            maxWidth: '665px',
            textAlign: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              width: '130px',
              height: '130px',
              backgroundColor: '#f1f5f9',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}>
              <img src={alvertenciaIcon} alt="Advertencia" style={{ width: '70px', height: '70px' }} />
            </div>
            <h3 style={{
              color: '#991b1b',
              fontSize: '24px',
              fontWeight: 'bold',
              margin: '0 0 32px 0',
              lineHeight: '1.3'
            }}>
              Este número de cuenta ya se<br />encuentra registrado.
            </h3>
            <button
              type="button"
              onClick={() => setShowDuplicateModal(false)}
              style={{
                backgroundColor: '#1e6091',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 36px',
                fontSize: '18px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
                gap: '10px'
              }}
            >
              <img src={returnIcon} alt="Regresar" style={{ width: '32px', height: '32px' }} />
              Regresar
            </button>
          </div>
        </div>
      )}

      {showConnectionErrorModal && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}>
          <div style={{
            backgroundColor: '#fffbeb',
            border: '2px solid #fcd34d',
            borderRadius: '12px',
            padding: '60px 40px',
            width: '100%',
            maxWidth: '665px',
            textAlign: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}>
              <img src={wifiOffIcon} alt="Error de conexión" style={{ width: '80px', height: '80px' }} />
            </div>
            <h3 style={{
              color: '#1f2937',
              fontSize: '24px',
              fontWeight: 'bold',
              margin: '0 0 16px 0',
              lineHeight: '1.3'
            }}>
              No pudimos completar tu registro
            </h3>
            <p style={{
              color: '#991b1b',
              fontSize: '16px',
              fontWeight: 'bold',
              margin: '0 0 32px 0',
              lineHeight: '1.4'
            }}>
              Verifica tu conexión e inténtalo nuevamente.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              style={{
                backgroundColor: '#1e6091',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 36px',
                fontSize: '18px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto'
              }}
            >
              Intentar nuevamente
            </button>
          </div>
        </div>
      )}

      {showGeneralErrorModal && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}>
          <div style={{
            backgroundColor: '#fef2f2',
            border: '2px solid #ef4444',
            borderRadius: '12px',
            padding: '60px 40px',
            width: '100%',
            maxWidth: '665px',
            textAlign: 'center',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <div style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}>
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M15 9l-6 6" />
                <path d="M9 9l6 6" />
              </svg>
            </div>
            <h3 style={{
              color: '#1f2937',
              fontSize: '24px',
              fontWeight: 'bold',
              margin: '0 0 16px 0',
              lineHeight: '1.3'
            }}>
              No pudimos crear tu cuenta
            </h3>
            <p style={{
              color: '#991b1b',
              fontSize: '16px',
              fontWeight: 'bold',
              margin: '0 0 32px 0',
              lineHeight: '1.4'
            }}>
              Ocurrió un error al crear tu cuenta. Por favor,<br />intenta nuevamente.
            </p>
            <button
              type="button"
              onClick={() => setShowGeneralErrorModal(false)}
              style={{
                backgroundColor: '#1e6091',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 36px',
                fontSize: '18px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
                gap: '10px'
              }}
            >
              <img src={returnIcon} alt="Regresar" style={{ width: '32px', height: '32px' }} />
              Regresar
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Register;
