import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import './FacturacionPanel.css';

// Íconos oficiales del proyecto
import iconLupa from '../../assets/Lupa de busqueda.svg';
import iconError from '../../assets/ix_error.svg';
import iconAdvertencia from '../../assets/Alvertencia.svg';
import iconCheck from '../../assets/cuida_check-circle-outline.svg';
import iconPerfil from '../../assets/icon-perfil.svg';
import iconRecibo from '../../assets/Icon-recibo.svg';

// Usuarios de referencia / padrón con cuenta y sector
const KNOWN_USERS = [
  { id: 1, nombre: 'Walter Benavides', cuenta: '0000-000001-000-0', sector: 'Sector Norte' },
  { id: 2, nombre: 'Javier Soriano', cuenta: '0000-000002-000-0', sector: 'Sector Centro' },
  { id: 3, nombre: 'Steven Campos', cuenta: '0000-000003-000-0', sector: 'Sector Este' },
  { id: 4, nombre: 'Ana Torres', cuenta: '1234-567890-123-4', sector: 'Sector Este' },
  { id: 5, nombre: 'María Gómez', cuenta: '9876-543210-987-6', sector: 'Sector Norte' },
  { id: 6, nombre: 'Carlos Ruiz', cuenta: '1111-222233-444-5', sector: 'Sector Sur' },
  { id: 7, nombre: 'Elena Vásquez', cuenta: '0000-000004-000-0', sector: 'Sector Centro' },
  { id: 8, nombre: 'Roberto Morales', cuenta: '0000-000005-000-0', sector: 'Sector Sur' },
];

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const ANIOS = ['2024', '2025', '2026', '2027'];

const getToken = () => localStorage.getItem('token');

export default function FacturacionPanel() {
  // ── Estado del formulario ──
  const [searchTermUser, setSearchTermUser] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [mesFacturado, setMesFacturado] = useState('Octubre');
  const [anoFacturado, setAnoFacturado] = useState('2026');
  const [modificarManual, setModificarManual] = useState(false);
  const [lecturaAnterior, setLecturaAnterior] = useState('0');
  const [lecturaActual, setLecturaActual] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ── Alertas y Mensajes de banner (Capturas 2, 3 y 4) ──
  const [errorBanner, setErrorBanner] = useState(null); // string
  const [warningBanner, setWarningBanner] = useState(null); // string

  // ── Modal de éxito (Captura 1) ──
  const [successModalData, setSuccessModalData] = useState(null); // { cuenta, periodo, consumo, total }

  // ── Lista de recibos y búsqueda (Captura 5) ──
  const [recibos, setRecibos] = useState([]);
  const [searchRecibos, setSearchRecibos] = useState('');

  // ── Referencia y desplazamiento horizontal de la tabla ──
  const tableContainerRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  const handleTableScroll = () => {
    if (!tableContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = tableContainerRef.current;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll > 0) {
      setScrollProgress((scrollLeft / maxScroll) * 100);
    } else {
      setScrollProgress(0);
    }
  };

  const scrollTableLeft = () => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollBy({ left: -140, behavior: 'smooth' });
    }
  };

  const scrollTableRight = () => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollBy({ left: 140, behavior: 'smooth' });
    }
  };

  // Cargar lista de recibos desde la API (con fallback de demostración si el backend no responde)
  const loadRecibos = useCallback(async () => {
    try {
      const res = await fetch('/api/receipts', {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          // Mapear con datos enriquecidos de usuario
          const mapped = data.map((r) => {
            const user = KNOWN_USERS.find(u => u.cuenta === r.numero_cuenta);
            return {
              id: r.id_recibo || r.id,
              cuenta: r.numero_cuenta,
              usuario: user ? `${user.nombre} (${user.sector})` : 'Usuario Registrado',
              periodo: r.periodo,
              lecturas: `${r.lectura_anterior} / ${r.lectura_actual}`,
              consumo: `${r.consumo} m³`,
              total: `$${Number(r.total).toFixed(2)}`,
              estado: r.estado || 'Pendiente'
            };
          });
          setRecibos(mapped);
          return;
        }
      }
    } catch (_) {
      // Backend offline o sin conexión
    }
  }, []);

  useEffect(() => {
    loadRecibos();
  }, [loadRecibos]);

  // Filtrado de usuarios según buscador de la barra
  const filteredUsers = useMemo(() => {
    const q = searchTermUser.trim().toLowerCase();
    if (!q) return KNOWN_USERS;
    return KNOWN_USERS.filter(
      u =>
        u.cuenta.toLowerCase().includes(q) ||
        u.nombre.toLowerCase().includes(q) ||
        u.sector.toLowerCase().includes(q)
    );
  }, [searchTermUser]);

  // Al seleccionar usuario, consultar la última lectura disponible
  const handleSelectAccount = async (cuenta) => {
    setSelectedAccount(cuenta);
    setErrorBanner(null);
    if (!cuenta) {
      setLecturaAnterior('0');
      return;
    }

    try {
      const res = await fetch(`/api/accounts/${encodeURIComponent(cuenta)}/last-reading`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ultima_lectura !== undefined) {
          setLecturaAnterior(String(data.ultima_lectura));
          return;
        }
      }
    } catch (_) {
      // Ignorar fallback
    }
    // Fallback: Si no tiene lectura anterior guardada, inicia en 0
    setLecturaAnterior('0');
  };

  // Cálculo en tiempo real del desglose del recibo
  const { consumo, cuotaBase, costoConsumo, totalPagar, isConsumoElevado } = useMemo(() => {
    const lAnt = parseFloat(lecturaAnterior) || 0;
    const lAct = lecturaActual === '' ? null : parseFloat(lecturaActual);

    let cons = 0;
    if (lAct !== null && !isNaN(lAct) && lAct >= lAnt) {
      cons = Math.round((lAct - lAnt) * 100) / 100;
    }

    const cBase = 4.50; // Tarifa base fija exacta
    const precioM3 = 1.50; // $1.50 por metro cúbico
    const cConsumo = Math.round(cons * precioM3 * 100) / 100;
    const total = Math.round((cBase + cConsumo) * 100) / 100;

    // Se detecta consumo elevado si supera el promedio (ej. > 300 m³)
    const elevado = cons > 300;

    return {
      consumo: cons,
      cuotaBase: cBase,
      costoConsumo: cConsumo,
      totalPagar: total,
      isConsumoElevado: elevado
    };
  }, [lecturaAnterior, lecturaActual]);

  // Actualizar banner de consumo elevado si corresponde
  useEffect(() => {
    if (isConsumoElevado) {
      setWarningBanner(
        `Consumo elevado detectado (${consumo} m³). Supera el promedio habitual del sector.`
      );
    } else {
      setWarningBanner(null);
    }
  }, [isConsumoElevado, consumo]);

  // Manejar emisión del recibo
  const handleGenerarRecibo = async (e) => {
    e.preventDefault();
    setErrorBanner(null);

    if (!selectedAccount) {
      setErrorBanner('Debe seleccionar un usuario o número de cuenta válido.');
      return;
    }

    if (lecturaActual === '' || isNaN(parseFloat(lecturaActual))) {
      setErrorBanner('Ingrese una medición de lectura actual válida.');
      return;
    }

    const lAnt = parseFloat(lecturaAnterior) || 0;
    const lAct = parseFloat(lecturaActual);

    if (lAct < lAnt) {
      setErrorBanner('La lectura actual no puede ser menor que la lectura anterior.');
      return;
    }

    // Convertir Mes y Año a formato ISO YYYY-MM
    const mesIndex = MESES.indexOf(mesFacturado) + 1;
    const mesISO = String(mesIndex).padStart(2, '0');
    const periodoISO = `${anoFacturado}-${mesISO}`;
    const periodoDisplay = `${mesFacturado} ${anoFacturado}`;

    setSubmitting(true);

    try {
      const response = await fetch('/api/receipts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({
          numero_cuenta: selectedAccount,
          periodo: periodoISO,
          lectura_anterior: lAnt,
          lectura_actual: lAct
        })
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 201) {
        // Éxito: Modal de éxito (Captura 1)
        const userObj = KNOWN_USERS.find(u => u.cuenta === selectedAccount);
        const nuevoRecibo = {
          id: Date.now(),
          cuenta: selectedAccount,
          usuario: userObj ? `${userObj.nombre} (${userObj.sector})` : 'Usuario Registrado',
          periodo: periodoDisplay,
          lecturas: `${lAnt} / ${lAct}`,
          consumo: `${consumo} m³`,
          total: `$${totalPagar.toFixed(2)}`,
          estado: 'Pendiente'
        };

        setRecibos(prev => [nuevoRecibo, ...prev]);

        setSuccessModalData({
          cuenta: selectedAccount,
          periodo: periodoDisplay,
          consumo: `${consumo} m³`,
          total: `$${totalPagar.toFixed(2)}`
        });

        // Limpiar para la siguiente medición
        setLecturaAnterior(String(lAct));
        setLecturaActual('');
      } else if (response.status === 409) {
        // Recibo duplicado (Captura 3)
        setErrorBanner(
          `Ya existe un recibo generado para la cuenta "${selectedAccount}" en el período ${periodoDisplay}.`
        );
      } else {
        // Otro error de servidor o conexión
        const msg = data?.error || 'No fue posible generar el recibo debido a un problema de conexión con el servidor. Intente nuevamente.';
        setErrorBanner(msg);
      }
    } catch (err) {
      // Error de conexión con el servidor (Captura 2)
      setErrorBanner(
        'No fue posible generar el recibo debido a un problema de conexión con el servidor. Intente nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Filtrado de la tabla de recibos emitidos
  const filteredRecibos = useMemo(() => {
    const q = searchRecibos.trim().toLowerCase();
    if (!q) return recibos;
    return recibos.filter(
      r =>
        r.cuenta.toLowerCase().includes(q) ||
        r.usuario.toLowerCase().includes(q) ||
        r.periodo.toLowerCase().includes(q) ||
        r.estado.toLowerCase().includes(q)
    );
  }, [recibos, searchRecibos]);

  return (
    <div className="facturacion-recibos-container">
      {/* ── BANNERS DE NOTIFICACIÓN SUPERIORES (CAPTURAS 2, 3 Y 4) ── */}
      {errorBanner && (
        <div className="emission-alert-banner banner-error">
          <div className="banner-left">
            <img src={iconError} alt="Error" className="banner-icon-error-img" />
            <p className="banner-text">
              <strong>Error de emisión:</strong> {errorBanner.replace(/^Error de emisión:\s*/i, '')}
            </p>
          </div>
          <button
            type="button"
            className="banner-close-btn"
            onClick={() => setErrorBanner(null)}
            aria-label="Cerrar alerta"
          >
            ✕
          </button>
        </div>
      )}

      {warningBanner && (
        <div className="emission-alert-banner banner-warning">
          <div className="banner-left">
            <img src={iconAdvertencia} alt="Advertencia" className="banner-icon-warning-img" />
            <p className="banner-text">
              <strong>Consumo elevado detectado ({consumo} m³).</strong> Supera el promedio habitual del sector.
            </p>
          </div>
          <button
            type="button"
            className="banner-close-btn"
            onClick={() => setWarningBanner(null)}
            aria-label="Cerrar advertencia"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── LAYOUT DE 2 COLUMNAS (CAPTURA 5) ── */}
      <div className="facturacion-columns-grid">
        {/* ============================================================== */}
        {/* COLUMNA IZQUIERDA: GENERACIÓN DE RECIBO POR CONSUMO            */}
        {/* ============================================================== */}
        <div className="facturacion-card form-column-card">
          <div className="fac-card-header">
            <svg className="fac-header-icon-blue" width="20" height="20" viewBox="0 0 28 28" fill="none">
              <path d="M16.9106 6.88904V0H5.63518C4.60182 0 3.75684 0.844984 3.75684 1.87834V25.6778C3.75684 26.7112 4.60182 27.5562 5.63518 27.5562H21.9159C22.9493 27.5562 23.7943 26.7112 23.7943 25.6778V6.88904H16.9106ZM16.2809 19.7253H8.14322V18.1591H16.2863V19.7253H16.2809ZM19.4133 15.9686H8.14322V14.4024H19.4186V15.9686H19.4133ZM19.4133 12.2119H8.14322V10.6457H19.4186V12.2119H19.4133Z" fill="#0284c7"/>
              <path opacity="0.8" d="M16.9102 0L23.7992 6.88904H16.9102V0Z" fill="#0284c7"/>
            </svg>
            <h3 className="fac-card-title">Generación de Recibo por Consumo</h3>
          </div>

          <form onSubmit={handleGenerarRecibo} className="fac-generation-form">
            {/* 1. Seleccionar Usuario */}
            <div className="fac-field-group">
              <label className="fac-label">Seleccionar Usuario (Número de Cuenta)</label>

              {/* Input buscador con icono de Lupa oficial */}
              <div className="search-input-wrapper">
                <img src={iconLupa} alt="Buscar" className="field-search-img" />
                <input
                  type="text"
                  placeholder="Buscar por cuenta, nombre o sector..."
                  value={searchTermUser}
                  onChange={(e) => setSearchTermUser(e.target.value)}
                  className="fac-input-search"
                />
              </div>

              {/* Select con cajón de icono de Impresora oficial (cil_print) */}
              <div className="select-user-group-row">
                <div className="select-printer-box" title="Cuenta">
                  <svg width="17" height="17" viewBox="0 0 41 41" fill="none">
                    <path d="M33.4962 10.2162V1.27588H7.33722V10.2162C5.70302 10.2999 4.16327 11.0076 3.03551 12.1932C1.90774 13.3789 1.27794 14.9521 1.276 16.5884V31.901H6.69919V29.3489H3.82809V16.5884C3.82923 15.5735 4.23292 14.6005 4.95059 13.8828C5.66825 13.1651 6.64129 12.7614 7.65623 12.7603H33.1771C34.1921 12.7614 35.1651 13.1651 35.8828 13.8828C36.6005 14.6005 37.0041 15.5735 37.0053 16.5884V29.3489H33.4962V31.901H39.5574V16.5884C39.5554 14.9521 38.9256 13.3789 37.7979 12.1932C36.6701 11.0076 35.1304 10.2999 33.4962 10.2162ZM30.9441 10.2082H9.88931V3.82797H30.9441V10.2082Z" fill="#64748b"/>
                    <path d="M31.5821 15.9507H34.1342V18.5028H31.5821V15.9507ZM9.25127 21.0549H6.06116V23.607H9.25127V39.5575H30.944V23.607H34.1342V21.0549H9.25127ZM28.392 37.0054H11.8034V23.607H28.392V37.0054Z" fill="#64748b"/>
                  </svg>
                </div>
                <select
                  value={selectedAccount}
                  onChange={(e) => handleSelectAccount(e.target.value)}
                  className="fac-select fac-select-with-box"
                >
                  <option value="">-- Seleccione un usuario / cuenta -</option>
                  {filteredUsers.map((user) => (
                    <option key={user.cuenta} value={user.cuenta}>
                      {user.nombre} ({user.cuenta} - {user.sector})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 2. Mes Facturado y Año */}
            <div className="fac-fields-row">
              <div className="fac-field-half">
                <label className="fac-label">Mes Facturado</label>
                <select
                  value={mesFacturado}
                  onChange={(e) => setMesFacturado(e.target.value)}
                  className="fac-select"
                >
                  {MESES.map((mes) => (
                    <option key={mes} value={mes}>{mes}</option>
                  ))}
                </select>
              </div>

              <div className="fac-field-half">
                <label className="fac-label">Año</label>
                <select
                  value={anoFacturado}
                  onChange={(e) => setAnoFacturado(e.target.value)}
                  className="fac-select"
                >
                  {ANIOS.map((ano) => (
                    <option key={ano} value={ano}>{ano}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Lectura Anterior (m³) */}
            <div className="fac-field-group">
              <div className="label-with-checkbox-row">
                <label className="fac-label">Lectura Anterior (m³)</label>
                <label className="manual-checkbox-label">
                  <input
                    type="checkbox"
                    checked={modificarManual}
                    onChange={(e) => setModificarManual(e.target.checked)}
                  />
                  <span>Modificar manualmente</span>
                </label>
              </div>

              <div className="measure-input-wrapper">
                <span className="measure-arrow-box">←</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={lecturaAnterior}
                  onChange={(e) => setLecturaAnterior(e.target.value)}
                  readOnly={!modificarManual}
                  className={`fac-input measure-input ${!modificarManual ? 'input-readonly' : ''}`}
                />
              </div>
            </div>

            {/* 4. Lectura Actual (m³) */}
            <div className="fac-field-group">
              <label className="fac-label">Lectura Actual (m³)</label>
              <div className="measure-input-wrapper">
                <span className="measure-arrow-box">→</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Ingrese medición actual"
                  value={lecturaActual}
                  onChange={(e) => setLecturaActual(e.target.value)}
                  className="fac-input measure-input"
                />
              </div>
            </div>

            {/* 5. Desglose del Recibo */}
            <div className="receipt-breakdown-card">
              <span className="breakdown-title">DESGLOSE DEL RECIBO</span>
              <div className="breakdown-row">
                <span className="breakdown-label">Consumo del Mes:</span>
                <strong className="breakdown-val">{consumo} m³</strong>
              </div>
              <div className="breakdown-row">
                <span className="breakdown-label">Cuota Base Fija:</span>
                <span className="breakdown-val">${cuotaBase.toFixed(2)}</span>
              </div>
              <div className="breakdown-row">
                <span className="breakdown-label">Costo por Consumo (m³ × $1.50):</span>
                <span className="breakdown-val">${costoConsumo.toFixed(2)}</span>
              </div>
              <div className="breakdown-divider" />
              <div className="breakdown-row breakdown-total-row">
                <span className="breakdown-total-label">Total a Pagar:</span>
                <span className="breakdown-total-val">${totalPagar.toFixed(2)}</span>
              </div>
            </div>

            {/* 6. Botón de Generar Recibo con icono oficial */}
            <button
              type="submit"
              disabled={submitting || !selectedAccount || lecturaActual === ''}
              className={`btn-generate-receipt ${(!selectedAccount || lecturaActual === '') ? 'btn-disabled' : ''}`}
            >
              <svg width="17" height="17" viewBox="0 0 28 28" fill="none" className="btn-receipt-svg">
                <path d="M16.9106 6.88904V0H5.63518C4.60182 0 3.75684 0.844984 3.75684 1.87834V25.6778C3.75684 26.7112 4.60182 27.5562 5.63518 27.5562H21.9159C22.9493 27.5562 23.7943 26.7112 23.7943 25.6778V6.88904H16.9106ZM16.2809 19.7253H8.14322V18.1591H16.2863V19.7253H16.2809ZM19.4133 15.9686H8.14322V14.4024H19.4186V15.9686H19.4133ZM19.4133 12.2119H8.14322V10.6457H19.4186V12.2119H19.4133Z" fill="#ffffff"/>
                <path opacity="0.8" d="M16.9102 0L23.7992 6.88904H16.9102V0Z" fill="#ffffff"/>
              </svg>
              {submitting ? 'Generando recibo...' : 'Generar y enviar recibo de pago'}
            </button>
          </form>
        </div>

        {/* ============================================================== */}
        {/* COLUMNA DERECHA: RECIBOS EMITIDOS                              */}
        {/* ============================================================== */}
        <div className="facturacion-card table-column-card">
          <div className="fac-card-header fac-table-header-row">
            <div className="fac-title-left">
              <svg className="fac-header-icon-blue" width="20" height="20" viewBox="0 0 28 28" fill="none">
                <path d="M16.9106 6.88904V0H5.63518C4.60182 0 3.75684 0.844984 3.75684 1.87834V25.6778C3.75684 26.7112 4.60182 27.5562 5.63518 27.5562H21.9159C22.9493 27.5562 23.7943 26.7112 23.7943 25.6778V6.88904H16.9106ZM16.2809 19.7253H8.14322V18.1591H16.2863V19.7253H16.2809ZM19.4133 15.9686H8.14322V14.4024H19.4186V15.9686H19.4133ZM19.4133 12.2119H8.14322V10.6457H19.4186V12.2119H19.4133Z" fill="#0284c7"/>
                <path opacity="0.8" d="M16.9102 0L23.7992 6.88904H16.9102V0Z" fill="#0284c7"/>
              </svg>
              <h3 className="fac-card-title">Recibos Emitidos</h3>
            </div>

            <div className="table-search-box">
              <img src={iconLupa} alt="Buscar" className="field-search-img-table" />
              <input
                type="text"
                placeholder="Buscar recibo..."
                value={searchRecibos}
                onChange={(e) => setSearchRecibos(e.target.value)}
                className="fac-input-table-search"
              />
            </div>
          </div>

          <div
            className="receipts-table-container"
            ref={tableContainerRef}
            onScroll={handleTableScroll}
          >
            <table className="receipts-table">
              <thead>
                <tr>
                  <th>Cuenta</th>
                  <th>Usuario / Titular</th>
                  <th>Período</th>
                  <th>Lecturas (Ant / Act)</th>
                  <th>Consumo</th>
                  <th>Total</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecibos.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="table-empty-cell">
                      <em>No hay recibos emitidos aún. Utilice el formulario para generar la primera factura.</em>
                    </td>
                  </tr>
                ) : (
                  filteredRecibos.map((recibo) => (
                    <tr key={recibo.id}>
                      <td className="account-number-td">{recibo.cuenta}</td>
                      <td className="user-name-td">{recibo.usuario}</td>
                      <td>{recibo.periodo}</td>
                      <td>{recibo.lecturas}</td>
                      <td><strong>{recibo.consumo}</strong></td>
                      <td className="total-cell">{recibo.total}</td>
                      <td>
                        <span className={`status-pill pill-${recibo.estado.toLowerCase()}`}>
                          {recibo.estado}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Barra de desplazamiento horizontal idéntica a la maqueta con flechas < y > */}
          <div className="table-horizontal-scroll-bar">
            <button
              type="button"
              className="table-scroll-btn btn-scroll-left"
              onClick={scrollTableLeft}
              title="Desplazar a la izquierda"
              aria-label="Desplazar a la izquierda"
            >
              &lt;
            </button>
            <div
              className="table-scroll-track"
              onClick={(e) => {
                if (!tableContainerRef.current) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                const ratio = Math.max(0, Math.min(1, clickX / rect.width));
                const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                tableContainerRef.current.scrollTo({ left: ratio * maxScroll, behavior: 'smooth' });
              }}
            >
              <div
                className="table-scroll-thumb"
                style={{
                  left: `${Math.min(75, Math.max(0, scrollProgress * 0.75))}%`,
                  width: '25%'
                }}
              />
            </div>
            <button
              type="button"
              className="table-scroll-btn btn-scroll-right"
              onClick={scrollTableRight}
              title="Desplazar a la derecha"
              aria-label="Desplazar a la derecha"
            >
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL DE ÉXITO EXACTO (CAPTURA 1)                               */}
      {/* ============================================================== */}
      {successModalData && (
        <div className="fac-modal-backdrop" onClick={() => setSuccessModalData(null)}>
          <div className="fac-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="fac-modal-close"
              onClick={() => setSuccessModalData(null)}
              aria-label="Cerrar modal"
            >
              ✕
            </button>

            <div className="fac-modal-circle-check">
              <img src={iconCheck} alt="Éxito" className="check-img" />
            </div>

            <h2 className="fac-modal-title">¡Recibo generado y enviado correctamente!</h2>
            <p className="fac-modal-subtitle">
              El recibo ya está disponible para el usuario asociado a esta cuenta.
            </p>

            <div className="fac-modal-info-box">
              <div className="fac-modal-info-col">
                <p><strong>Cuenta:</strong> {successModalData.cuenta}</p>
                <p><strong>Consumo:</strong> {successModalData.consumo}</p>
              </div>
              <div className="fac-modal-info-col">
                <p><strong>Período:</strong> {successModalData.periodo}</p>
                <p className="total-highlight"><strong>Total:</strong> {successModalData.total}</p>
              </div>
            </div>

            <button
              type="button"
              className="fac-modal-btn-accept"
              onClick={() => setSuccessModalData(null)}
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
