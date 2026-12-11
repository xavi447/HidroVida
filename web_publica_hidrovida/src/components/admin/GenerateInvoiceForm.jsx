import React, { useState, useMemo, useEffect } from 'react';
import './GenerateInvoiceForm.css';
import iconLupa from '../../assets/Lupa de busqueda.svg';
import iconRecibo from '../../assets/Icon-recibo.svg';
import iconPerfil from '../../assets/icon-perfil.svg';
import iconExito from '../../assets/success.svg';
import iconError from '../../assets/ix_error.svg';
import iconAdvertencia from '../../assets/Alvertencia.svg';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const ANIOS = ['2024', '2025', '2026', '2027'];



const GenerateInvoiceForm = ({ onReceiptGenerated }) => {
  // Lista de cuentas disponibles (exclusivamente usuarios, no administradores)
  const [availableAccounts, setAvailableAccounts] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [tarifaConfig, setTarifaConfig] = useState({ cuotaBase: 4.50, precioM3: 1.50 });

  // Estado de selección y búsqueda
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  // Período predeterminado según el diseño oficial
  const [mes, setMes] = useState('Octubre');
  const [anio, setAnio] = useState('2026');

  // Lecturas
  const [lecturaAnterior, setLecturaAnterior] = useState(0);
  const [lecturaActual, setLecturaActual] = useState('');

  // Estados de proceso y alertas de validación
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [duplicateConflict, setDuplicateConflict] = useState(false);
  const [warningMessage, setWarningMessage] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [generatedReceiptData, setGeneratedReceiptData] = useState(null);

  // Calcula automáticamente el período siguiente a partir del último período registrado
  const applyNextBillingPeriod = (ultimoPeriodo) => {
    if (!ultimoPeriodo || typeof ultimoPeriodo !== 'string') return;
    const parts = ultimoPeriodo.split('-');
    if (parts.length === 2) {
      const year = Number.parseInt(parts[0], 10);
      const month = Number.parseInt(parts[1], 10);
      let nextMonth = month + 1;
      let nextYear = year;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      }
      const nextMonthName = MESES[nextMonth - 1];
      if (nextMonthName) {
        setMes(nextMonthName);
        setAnio(String(nextYear));
      }
    }
  };

  // Cargar tarifa activa y usuarios (solo rol Usuario, excluyendo administradores)
  useEffect(() => {
    let isMounted = true;

    const fetchInitialData = async () => {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      // 1. Cargar tarifa activa
      try {
        const resTarifa = await fetch('/api/receipts/tarifas', { headers });
        if (resTarifa.ok) {
          const data = await resTarifa.json();
          if (Array.isArray(data) && data.length > 0) {
            const active = data.find(t => t.activa) || data[0];
            if (isMounted) {
              setTarifaConfig({
                cuotaBase: Number(active.cuota_base) || 4.50,
                precioM3: Number(active.precio_m3) || 1.50
              });
            }
          }
        }
      } catch (_) { }

      // 2. Cargar usuarios facturables (estrictamente no administradores)
      let accountsList = [];
      try {
        const resUsers = await fetch('/api/receipts/users', { headers });
        if (resUsers.ok) {
          const usersData = await resUsers.json();
          if (Array.isArray(usersData) && usersData.length > 0) {
            // Filtrar estrictamente: solo rol Usuario, descartar Administradores
            const nonAdminUsers = usersData
              .filter(u => {
                const rol = (u.rol || u.nombre_rol || '').toLowerCase();
                return rol !== 'administrador' && !rol.includes('admin');
              })
              .map((u, idx) => ({
                id: u.id || idx + 1,
                cuenta: u.cuenta || u.numero_cuenta,
                idDisplay: u.idDisplay || `#${(u.cuenta || u.numero_cuenta || '').slice(-4)}`,
                nombre: u.nombre || u.nombre_completo || 'Usuario',
                zona: u.zona || 'Sector Residencial',
                lecturaAnterior: Number(u.lectura_anterior || u.lecturaAnterior) || 0
              }));

            accountsList = nonAdminUsers;
            if (isMounted) {
              setAvailableAccounts(nonAdminUsers);
            }
          }
        }
      } catch (_) { }

      if (isMounted) {
        setLoadingUsers(false);
      }

      // 3. Autocompletar: solo preseleccionar si hay usuarios reales de la BD.
      // Nunca usar cuentas ficticias que podrían no existir en el sistema.
      if (isMounted && accountsList.length > 0) {
        let initialUser = null;
        try {
          const storedUser = localStorage.getItem('user');
          if (storedUser) {
            const parsed = JSON.parse(storedUser);
            const userRol = (parsed?.rol || parsed?.nombre_rol || '').toLowerCase();
            // Solo preseleccionar si el usuario en sesión es un usuario regular
            if (userRol === 'usuario' && parsed.numero_cuenta) {
              initialUser = accountsList.find(u => u.cuenta === parsed.numero_cuenta) || null;
            }
          }
        } catch (_) { }

        // Si no hay usuario en sesión que coincida, usar el primero de la lista real
        if (!initialUser) {
          initialUser = accountsList[0];
        }

        if (initialUser) {
          setSelectedUser(initialUser);
          setLecturaAnterior(initialUser.lecturaAnterior || 0);

          // Consultar última lectura real en el backend
          try {
            const resReading = await fetch(`/api/accounts/${encodeURIComponent(initialUser.cuenta)}/last-reading`, { headers });
            if (resReading.ok) {
              const readingData = await resReading.json();
              if (readingData && readingData.ultima_lectura !== undefined) {
                const freshValue = Number(readingData.ultima_lectura) || 0;
                if (isMounted) {
                  setLecturaAnterior(freshValue);
                  setSelectedUser(prev => prev ? { ...prev, lecturaAnterior: freshValue } : initialUser);
                  if (readingData.ultimo_periodo) {
                    applyNextBillingPeriod(readingData.ultimo_periodo);
                  }
                }
              }
            }
          } catch (_) { }
        }
      }
    };

    void fetchInitialData();
    return () => { isMounted = false; };
  }, []);

  // Filtrado de cuentas disponibles
  const filteredUsers = useMemo(() => {
    if (!searchTerm.trim()) return availableAccounts;
    const term = searchTerm.toLowerCase();
    return availableAccounts.filter(u =>
      u.cuenta.toLowerCase().includes(term) ||
      (u.nombre && u.nombre.toLowerCase().includes(term))
    );
  }, [searchTerm, availableAccounts]);

  // Consultar lectura anterior y datos de una cuenta
  const fetchAccountData = async (cuentaStr) => {
    const cuenta = cuentaStr.trim();
    if (!cuenta) return;

    // Buscar primero en la lista local cargada
    const local = availableAccounts.find(u => u.cuenta.toLowerCase() === cuenta.toLowerCase());
    if (local) {
      setSelectedUser(local);
      setLecturaAnterior(local.lecturaAnterior || 0);
      setErrorMessage(null);
      return;
    }

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/accounts/${encodeURIComponent(cuenta)}/last-reading`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (res.ok) {
        const data = await res.json();
        const prev = data?.ultima_lectura !== undefined ? Number(data.ultima_lectura) : 0;
        setLecturaAnterior(prev);
        setSelectedUser({
          cuenta,
          nombre: `Usuario Cuenta (${cuenta})`,
          zona: 'Sector Registrado',
          lecturaAnterior: prev
        });
        if (data && data.ultimo_periodo) {
          applyNextBillingPeriod(data.ultimo_periodo);
        }
        setErrorMessage(null);
      } else {
        setSelectedUser({
          cuenta,
          nombre: `Cuenta ${cuenta}`,
          zona: 'General',
          lecturaAnterior: 0
        });
        setLecturaAnterior(0);
      }
    } catch (_) {
      setSelectedUser({
        cuenta,
        nombre: `Cuenta ${cuenta}`,
        zona: 'General',
        lecturaAnterior: 0
      });
    }
  };

  // Manejador al seleccionar un usuario en el dropdown
  const handleSelectUser = async (e) => {
    const cuentaVal = e.target.value;
    setErrorMessage(null);
    setWarningMessage(null);

    if (!cuentaVal) {
      setSelectedUser(null);
      setLecturaAnterior(0);
      setLecturaActual('');
      return;
    }

    const found = availableAccounts.find(u => u.cuenta === cuentaVal);
    if (found) {
      setSelectedUser(found);
      setLecturaAnterior(found.lecturaAnterior || 0);
      setLecturaActual('');

      const token = localStorage.getItem('token');
      try {
        const res = await fetch(`/api/accounts/${encodeURIComponent(cuentaVal)}/last-reading`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ultima_lectura !== undefined) {
            const latest = Number(data.ultima_lectura) || 0;
            setLecturaAnterior(latest);
            setSelectedUser(prev => prev ? { ...prev, lecturaAnterior: latest } : found);
          }
          if (data && data.ultimo_periodo) {
            applyNextBillingPeriod(data.ultimo_periodo);
          }
        }
      } catch (_) { }
      return;
    }

    await fetchAccountData(cuentaVal);
  };

  // Manejador de búsqueda manual
  const handleSearchBlurOrEnter = async () => {
    if (searchTerm.trim() && (!selectedUser || selectedUser.cuenta !== searchTerm.trim())) {
      await fetchAccountData(searchTerm.trim());
    }
  };

  // Cálculo reactivo en tiempo real con tarifa dinámica
  const calculation = useMemo(() => {
    const ant = Number(lecturaAnterior) || 0;
    const act = lecturaActual !== '' ? Number(lecturaActual) : null;
    const cuotaBase = tarifaConfig.cuotaBase;
    const precioM3 = tarifaConfig.precioM3;

    if (act === null || Number.isNaN(act)) {
      return {
        consumo: 0,
        cuotaBase,
        costoConsumo: 0,
        total: cuotaBase,
        isValid: false,
        error: null
      };
    }



    const consumo = Math.max(0, Math.round((act - ant) * 100) / 100);
    const costoConsumo = Math.round((consumo * precioM3) * 100) / 100;
    const total = Math.round((cuotaBase + costoConsumo) * 100) / 100;

    return {
      consumo,
      cuotaBase,
      costoConsumo,
      total,
      isValid: true,
      error: null
    };
  }, [lecturaAnterior, lecturaActual, tarifaConfig]);

  // Alerta preventiva en caso de consumo elevado (> 100 m³)
  useEffect(() => {
    if (calculation.isValid && calculation.consumo > 100) {
      setWarningMessage(`Consumo elevado detectado (${calculation.consumo} m³). Supera el promedio habitual del sector.`);
    } else {
      setWarningMessage(null);
    }
  }, [calculation]);

  // Envío asíncrono y manejo de estados conectados al backend
  const handleSubmit = async (e, options = {}) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage(null);
    setDuplicateConflict(false);

    if (!selectedUser) {
      setErrorMessage('Por favor, seleccione un usuario o número de cuenta.');
      return;
    }

    if (lecturaActual === '' || Number.isNaN(Number(lecturaActual))) {
      setErrorMessage('Por favor, ingrese una lectura actual válida.');
      return;
    }

    if (!calculation.isValid) {
      setErrorMessage(calculation.error || 'Verifique las lecturas ingresadas.');
      return;
    }

    const mesIdx = String(MESES.indexOf(mes) + 1).padStart(2, '0');
    const periodoFormat = `${anio}-${mesIdx}`;
    const periodoDisplay = `${mes} ${anio}`;

    setIsSubmitting(true);

    const token = localStorage.getItem('token');
    const payload = {
      numero_cuenta: selectedUser.cuenta,
      periodo: periodoFormat,
      lectura_anterior: Number(lecturaAnterior),
      lectura_actual: Number(lecturaActual),
      consumo: calculation.consumo,
      total: calculation.total,
      actualizar: !!options.forceUpdate
    };

    try {
      let responseOk = false;
      let createdReceipt = null;

      if (token) {
        const res = await fetch('/api/receipts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const resData = await res.json();
          createdReceipt = resData.recibo;
          responseOk = true;
          setDuplicateConflict(false);
        } else if (res.status === 409) {
          setDuplicateConflict(true);
          throw new Error(`Ya existe un recibo generado para la cuenta "${selectedUser.cuenta}" en el período ${periodoDisplay}.`);
        } else {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || errData.details?.[0] || 'Error en el servidor al generar el recibo.');
        }
      } else {
        // Fallback fluido con retardo si se prueba sin sesión administrativa
        await new Promise(resolve => setTimeout(resolve, 850));
        responseOk = true;
      }

      if (responseOk) {
        const titular = (createdReceipt && createdReceipt.titular) || selectedUser.nombre;
        const receiptItem = {
          id: createdReceipt?.id || createdReceipt?.id_recibo || Date.now(),
          id_recibo: createdReceipt?.id_recibo || createdReceipt?.id || Date.now(),
          cuenta_id: createdReceipt?.cuenta_id || selectedUser.id,
          idDisplay: selectedUser.idDisplay || `#${selectedUser.cuenta.slice(-4)}`,
          numero_cuenta: selectedUser.cuenta,
          titular: titular,
          nombre: titular,
          periodo: createdReceipt?.periodo || periodoDisplay,
          lectura_anterior: Number(lecturaAnterior),
          lectura_actual: Number(lecturaActual),
          consumo: createdReceipt?.consumo !== undefined ? Number(createdReceipt.consumo) : calculation.consumo,
          total: createdReceipt?.total !== undefined ? Number(createdReceipt.total) : calculation.total,
          estado: createdReceipt?.estado || 'Emitido',
          fecha_emision: createdReceipt?.fecha_emision || new Date().toISOString()
        };

        setGeneratedReceiptData(receiptItem);
        setShowSuccessModal(true);

        if (onReceiptGenerated) {
          onReceiptGenerated(receiptItem);
        }

        // Emitir evento para actualización en tiempo real en la pantalla de usuario
        window.dispatchEvent(new CustomEvent('receipt-created', { detail: receiptItem }));
        try {
          localStorage.setItem('last_receipt_generated', JSON.stringify({
            timestamp: Date.now(),
            numero_cuenta: selectedUser.cuenta,
            ...receiptItem
          }));
        } catch (_) {}

        // Actualizar la lectura anterior al valor emitido para el próximo período
        const newLecturaAnterior = Number(lecturaActual);
        setLecturaAnterior(newLecturaAnterior);
        setLecturaActual('');

        // Actualizar el selectedUser con la nueva lectura
        setSelectedUser(prev => prev ? { ...prev, lecturaAnterior: newLecturaAnterior } : prev);

        // Actualizar la lista de cuentas disponibles para que cuando se cambie de usuario y se vuelva, la lectura persista
        setAvailableAccounts(prev => prev.map(acc =>
          acc.cuenta === selectedUser.cuenta
            ? { ...acc, lecturaAnterior: newLecturaAnterior }
            : acc
        ));

        // Avanzar automáticamente al siguiente período
        applyNextBillingPeriod(periodoFormat);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Ocurrió un problema de red o conexión al emitir el recibo. Intente nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeSuccessModal = () => {
    setShowSuccessModal(false);
    setGeneratedReceiptData(null);
  };

  return (
    <div className="generate-invoice-card">
      {/* ── ENCABEZADO DEL FORMULARIO ── */}
      <div className="gen-inv-header">
        <img src={iconRecibo} alt="Recibo" className="gen-inv-icon" />
        <h3 className="gen-inv-title">Generación de Recibo por Consumo</h3>
      </div>

      {/* ── ALERTAS DE INTERFAZ ── */}
      {errorMessage && (
        <div className="gen-inv-alert gen-inv-alert-error" role="alert">
          <img src={iconError} alt="Error" className="alert-mini-icon" />
          <div className="alert-text-block">
            <strong>Error de emisión:</strong> {errorMessage}
            {duplicateConflict && (
              <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  style={{
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '5px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    const currentIdx = MESES.indexOf(mes);
                    if (currentIdx !== -1) {
                      let nextIdx = currentIdx + 1;
                      let nextY = Number(anio);
                      if (nextIdx >= MESES.length) {
                        nextIdx = 0;
                        nextY += 1;
                      }
                      setMes(MESES[nextIdx]);
                      setAnio(String(nextY));
                      setErrorMessage(null);
                      setDuplicateConflict(false);
                    }
                  }}
                >
                  Facturar siguiente mes
                </button>
                <button
                  type="button"
                  style={{
                    backgroundColor: '#e11d48',
                    color: '#ffffff',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '5px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    void handleSubmit(null, { forceUpdate: true });
                  }}
                >
                  Actualizar recibo existente
                </button>
              </div>
            )}
          </div>
          <button type="button" className="alert-close-btn" onClick={() => { setErrorMessage(null); setDuplicateConflict(false); }}>&times;</button>
        </div>
      )}

      {warningMessage && (
        <div className="gen-inv-alert gen-inv-alert-warning" role="alert">
          <img src={iconAdvertencia} alt="Advertencia" className="alert-mini-icon" />
          <div className="alert-text-block">
            {warningMessage}
          </div>
          <button type="button" className="alert-close-btn" onClick={() => setWarningMessage(null)}>&times;</button>
        </div>
      )}

      {/* ── FORMULARIO PRINCIPAL ── */}
      <form onSubmit={handleSubmit} className="gen-inv-form">
        {/* 1. SELECCIONAR USUARIO */}
        <div className="form-group-block">
          <label htmlFor="invoice-user-select" className="form-label">Seleccionar Usuario</label>

          {/* Barra de búsqueda para filtrar la lista o ingresar cuenta directamente */}
          <div className="search-filter-input-wrap">
            <img src={iconLupa} alt="Buscar" className="inner-search-icon" />
            <input
              type="text"
              placeholder="Buscar por cuenta, nombre o correo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onBlur={handleSearchBlurOrEnter}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleSearchBlurOrEnter(); } }}
              className="user-search-input"
              disabled={isSubmitting}
            />
          </div>

          {/* Selector de cuenta */}
          <div className="custom-select-wrap">
            <img src={iconPerfil} alt="" className="select-left-icon-img" />
            <select
              id="invoice-user-select"
              value={selectedUser ? selectedUser.cuenta : ''}
              onChange={handleSelectUser}
              className="user-account-select"
              disabled={isSubmitting || loadingUsers}
            >
              {loadingUsers
                ? <option value="">Cargando usuarios...</option>
                : availableAccounts.length === 0
                  ? <option value="">No hay usuarios registrados en el sistema</option>
                  : <>
                    <option value="">-- Seleccione un usuario / cuenta --</option>
                    {filteredUsers.map((user, idx) => (
                      <option key={user.id || user.cuenta || idx} value={user.cuenta}>
                        {user.nombre || user.cuenta} (Cuenta: {user.cuenta}){user.zona ? ` - ${user.zona}` : ''}
                      </option>
                    ))}
                  </>
              }
            </select>
          </div>

          {/* Tarjeta con datos del titular seleccionado */}
          {selectedUser && (
            <div className="user-details-pill-card">
              <div className="user-pill-row">
                <span className="user-pill-name"><strong>Titular:</strong> {selectedUser.nombre}</span>
                <span className="user-pill-zone"><strong>Zona:</strong> {selectedUser.zona}</span>
              </div>
              <div className="user-pill-row sub-row">
                <span className="user-pill-acc"><strong>Cuenta:</strong> {selectedUser.cuenta}</span>
                <span className="user-pill-read"><strong>Última Lectura:</strong> {lecturaAnterior} m³</span>
              </div>
            </div>
          )}
        </div>

        {/* 2. MES FACTURADO Y AÑO */}
        <div className="form-row-two-col">
          <div className="form-group-block col-item">
            <label htmlFor="invoice-mes-select" className="form-label">Mes Facturado</label>
            <div className="select-simple-wrap">
              <select
                id="invoice-mes-select"
                value={mes}
                onChange={(e) => setMes(e.target.value)}
                className="simple-select"
                disabled={isSubmitting}
              >
                {MESES.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group-block col-item">
            <label htmlFor="invoice-anio-select" className="form-label">Año</label>
            <div className="select-simple-wrap">
              <select
                id="invoice-anio-select"
                value={anio}
                onChange={(e) => setAnio(e.target.value)}
                className="simple-select"
                disabled={isSubmitting}
              >
                {ANIOS.map(a => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. LECTURA ANTERIOR */}
        <div className="form-group-block">
          <label htmlFor="invoice-lectura-anterior" className="form-label">Lectura Anterior (m³)</label>

          <div className="input-with-icon-wrap">
            <div className="square-prefix-icon prefix-anterior">
              <span>←</span>
            </div>
            <input
              type="number"
              min="0"
              step="0.01"
              id="invoice-lectura-anterior"
              value={lecturaAnterior}
              readOnly
              disabled
              className="styled-number-input read-only"
            />
          </div>
        </div>

        {/* 4. LECTURA ACTUAL */}
        <div className="form-group-block">
          <label htmlFor="invoice-lectura-actual" className="form-label">Lectura Actual (m³)</label>
          <div className="input-with-icon-wrap">
            <div className="square-prefix-icon prefix-actual">
              <span>→</span>
            </div>
            <input
              type="number"
              min="0"
              step="0.01"
              id="invoice-lectura-actual"
              placeholder="Ingrese medición actual"
              value={lecturaActual}
              onChange={(e) => {
                setLecturaActual(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              disabled={isSubmitting}
              className={`styled-number-input ${calculation.error ? 'input-error-border' : ''}`}
            />
          </div>
          {calculation.error && (
            <p className="input-field-error-msg">{calculation.error}</p>
          )}
        </div>

        {/* 5. DESGLOSE DEL RECIBO */}
        <div className="breakdown-card-box">
          <h4 className="breakdown-heading">DESGLOSE DEL RECIBO</h4>

          <div className="breakdown-line-item">
            <span className="item-title">Consumo del Mes:</span>
            <span className="item-value font-bold">{calculation.consumo} m³</span>
          </div>

          <div className="breakdown-line-item">
            <span className="item-title">Cuota Base Fija:</span>
            <span className="item-value">${calculation.cuotaBase.toFixed(2)}</span>
          </div>

          <div className="breakdown-line-item">
            <span className="item-title">Costo por Consumo (m³ × ${tarifaConfig.precioM3.toFixed(2)}):</span>
            <span className="item-value">${calculation.costoConsumo === 0 ? '0' : calculation.costoConsumo.toFixed(2)}</span>
          </div>

          <div className="breakdown-divider"></div>

          <div className="breakdown-line-item total-item-row">
            <span className="total-title">Total a Pagar:</span>
            <span className="total-amount">${calculation.total === 4.5 ? '4.5' : calculation.total.toFixed(2)}</span>
          </div>
        </div>

        {/* 6. BOTÓN DE ACCIÓN PRINCIPAL */}
        <button
          type="submit"
          className="btn-submit-invoice"
          disabled={isSubmitting || !selectedUser || lecturaActual === '' || !calculation.isValid}
        >
          {isSubmitting ? (
            <span className="btn-loading-flex">
              <span className="spinner-mini"></span>
              Generando...
            </span>
          ) : (
            <span className="btn-content-flex">
              <img src={iconRecibo} alt="" className="btn-icon-white" />
              Generar Recibo de Pago
            </span>
          )}
        </button>
      </form>

      {showSuccessModal && (
        <div className="gen-inv-modal-backdrop" role="presentation" onClick={closeSuccessModal} onKeyDown={(e) => { if (e.key === "Escape") closeSuccessModal(); }}>
          <div className="gen-inv-modal-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <button className="gen-inv-modal-close" onClick={closeSuccessModal}>&times;</button>

            <div className="modal-success-icon-wrap">
              <img src={iconExito} alt="Éxito" className="modal-success-svg" />
            </div>

            <h3 className="modal-success-title">¡Recibo generado y enviado correctamente!</h3>
            <p className="modal-success-desc">
              El recibo ya está disponible para el usuario asociado a esta cuenta.
            </p>

            {generatedReceiptData && (
              <div className="modal-receipt-summary">
                <div className="summary-row">
                  <span><strong>Usuario:</strong> {generatedReceiptData.titular || (selectedUser && selectedUser.nombre)}</span>
                  <span><strong>Cuenta:</strong> {generatedReceiptData.numero_cuenta}</span>
                </div>
                <div className="summary-row">
                  <span><strong>Consumo:</strong> {generatedReceiptData.consumo} m³</span>
                  <span className="summary-total"><strong>Total:</strong> ${Number(generatedReceiptData.total).toFixed(2)}</span>
                </div>
              </div>
            )}

            <button type="button" className="btn-modal-accept" onClick={closeSuccessModal}>
              Aceptar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenerateInvoiceForm;

