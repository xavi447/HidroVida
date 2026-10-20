import React, { useState, useContext } from 'react';
import { DataContext } from '../../App';
import './AdminControlConsole.css';
import FacturacionPanel from './FacturacionPanel';
import iconSpeedometer from '../../assets/ion_speedometer.svg';

// Reportes iniciales de la comunidad exactamente según la captura
const INITIAL_REPORTS = [
  {
    id: 1,
    categoria: 'AGUA TURBIA',
    badgeColor: 'red',
    fechaHora: '05/06/2026 03:15 a. m.',
    detalle: 'El agua está saliendo con un color ligeramente amarillento, aunque sin mal olor.',
    ubicacion: 'Sector Este, Residencial Las Lomas',
    contacto: 'Ana Torres - 555-0456',
  },
  {
    id: 2,
    categoria: 'FUGA DE AGUA',
    badgeColor: 'red',
    fechaHora: '05/06/2026 02:30 a. m.',
    detalle: 'Se reporta una fuga importante de agua potable en la acera este de la avenida principal que está afectando el tránsito peatonal.',
    ubicacion: 'Sector Norte, Av. Principal',
    contacto: 'María Gómez - 555-0123',
  },
  {
    id: 3,
    categoria: 'PRESIÓN BAJA',
    badgeColor: 'yellow',
    fechaHora: '04/06/2026 09:45 a. m.',
    detalle: 'Desde ayer por la tarde la presión del agua es muy débil en toda la cuadra.',
    ubicacion: 'Sector Sur, Calle 8',
    contacto: 'Carlos Ruiz - 555-0199',
  },
  {
    id: 4,
    categoria: 'CONSULTA DE FACTURACIÓN',
    badgeColor: 'blue',
    fechaHora: '02/06/2026 04:00 a. m.',
    detalle: 'Duda respecto al monto del último recibo emitido.',
    ubicacion: 'General',
    contacto: 'Luis Martínez - 555-0789',
  },
];

// Usuarios mock para la pestaña de gestión de usuarios
const INITIAL_USERS = [
  { id: 1, nombre: 'Walter Benavides', cuenta: '0000-000001-000-0', rol: 'Administrador', estado: 'Activo', zona: 'Sector Norte' },
  { id: 2, nombre: 'Javier Soriano', cuenta: '0000-000002-000-0', rol: 'Administrador', estado: 'Activo', zona: 'Sector Centro' },
  { id: 3, nombre: 'Steven Campos', cuenta: '0000-000003-000-0', rol: 'Administrador', estado: 'Activo', zona: 'Sector Este' },
  { id: 4, nombre: 'Ana Torres', cuenta: '1234-567890-123-4', rol: 'Usuario', estado: 'Activo', zona: 'Sector Este' },
  { id: 5, nombre: 'María Gómez', cuenta: '9876-543210-987-6', rol: 'Usuario', estado: 'Activo', zona: 'Sector Norte' },
  { id: 6, nombre: 'Carlos Ruiz', cuenta: '1111-222233-444-5', rol: 'Usuario', estado: 'Activo', zona: 'Sector Sur' },
];

export default function AdminControlConsole({ initialTab = 'alertas' }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const { alertsData, setAlertsData } = useContext(DataContext) || {};

  // Estado del formulario de nueva alerta
  const [tipoAlerta, setTipoAlerta] = useState('');
  const [zonaAfectada, setZonaAfectada] = useState('');
  const [tituloAlerta, setTituloAlerta] = useState('');
  const [fechaEvento, setFechaEvento] = useState('');
  const [horaInicio, setHoraInicio] = useState('02');
  const [minutoInicio, setMinutoInicio] = useState('00');
  const [periodoInicio, setPeriodoInicio] = useState('PM');
  const [motivoAlerta, setMotivoAlerta] = useState('');
  const [descripcionExtendida, setDescripcionExtendida] = useState('');
  const [formFeedback, setFormFeedback] = useState(null);

  // Estado de reportes comunitarios y buscador
  const [reportes, setReportes] = useState(INITIAL_REPORTS);
  const [filtroReportes, setFiltroReportes] = useState('');

  // Manejar resolución / eliminación de reporte de falla
  const handleResolveReport = (id) => {
    setReportes((prev) => prev.filter((r) => r.id !== id));
  };

  // Filtrado de reportes
  const filteredReports = reportes.filter((r) => {
    const q = (filtroReportes || '').toLowerCase();
    return (
      (r.categoria && r.categoria.toLowerCase().includes(q)) ||
      (r.detalle && r.detalle.toLowerCase().includes(q)) ||
      (r.ubicacion && r.ubicacion.toLowerCase().includes(q)) ||
      (r.contacto && r.contacto.toLowerCase().includes(q))
    );
  });

  // Fallback de alertas activas
  const currentAlerts = alertsData && alertsData.length > 0 ? alertsData : [
    {
      id: 1,
      tipo: 'red',
      titulo: 'Alerta activa',
      fecha: 'Corte de agua hoy 2:00 p.m. - 6:00 p.m.',
      zona: 'Sector Norte / Este.',
      motivo: 'Reparación de válvula en tubería matriz.',
    },
    {
      id: 2,
      tipo: 'yellow',
      titulo: 'Próximo corte',
      fecha: 'Lunes 28 de abril; todo el día.',
      zona: 'Todo el cantón.',
      motivo: 'Mantenimiento preventivo de red.',
    },
    {
      id: 3,
      tipo: 'blue',
      titulo: 'Información',
      fecha: 'Esta semana',
      zona: 'Comunidad Central.',
      motivo: 'Asamblea general informativa.',
    },
    {
      id: 4,
      tipo: 'blue',
      titulo: 'Información',
      fecha: 'Esta semana',
      zona: 'Comunidad Central.',
      motivo: 'Reunión de ADESCO.',
    },
  ];

  // Manejar publicación de nueva alerta (T-002)
  const handlePublishAlert = async (e) => {
    e.preventDefault();

    if (!tipoAlerta || !zonaAfectada || !tituloAlerta) {
      setFormFeedback({ tipo: 'error', mensaje: 'Por favor completa al menos Tipo, Zona y Título de la alerta.' });
      setTimeout(() => setFormFeedback(null), 3500);
      return;
    }

    // Convertir hora 12h AM/PM a formato HH:mm de 24 horas requerido por el validador
    let hourNum = parseInt(horaInicio, 10);
    if (periodoInicio === 'PM' && hourNum < 12) hourNum += 12;
    if (periodoInicio === 'AM' && hourNum === 12) hourNum = 0;
    const horaHHmm = `${String(hourNum).padStart(2, '0')}:${minutoInicio}`;
    const fechaISO = fechaEvento || new Date().toISOString().split('T')[0];

    const token = localStorage.getItem('token');
    let publishedAlert = null;

    const payload = {
      tipo_alerta: tipoAlerta,
      zona_afectada: zonaAfectada,
      titulo: tituloAlerta,
      fecha_evento: fechaISO,
      hora_inicio: horaHHmm,
      motivo: motivoAlerta || 'Mantenimiento del sistema de distribución',
      descripcion: descripcionExtendida || 'Aviso oficial emitido por la administración de HidroVida.',
      visible_publico: true
    };

    try {
      if (token) {
        const resp = await fetch('/api/alerts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        if (resp.ok) {
          const resData = await resp.json();
          publishedAlert = resData.alert;
        } else {
          const errData = await resp.json().catch(() => ({}));
          console.warn('API /api/alerts rechazada:', errData);
        }
      }
    } catch (apiErr) {
      console.warn('Error comunicando con /api/alerts:', apiErr.message);
    }

    const nuevaAlerta = publishedAlert || {
      id: Date.now(),
      id_alerta: Date.now(),
      tipo: tipoAlerta,
      severity: tipoAlerta === 'red' ? 'ALTA' : tipoAlerta === 'yellow' ? 'MEDIA' : 'INFO',
      titulo: tituloAlerta,
      fecha: fechaEvento ? `${fechaEvento} ${horaInicio}:${minutoInicio} ${periodoInicio}` : `Hoy ${horaInicio}:${minutoInicio} ${periodoInicio}`,
      zona: zonaAfectada,
      motivo: motivoAlerta || 'Mantenimiento del sistema de distribución',
      descripcion: descripcionExtendida || 'Aviso oficial emitido por la administración de HidroVida.',
    };

    if (setAlertsData) {
      setAlertsData([nuevaAlerta, ...currentAlerts]);
    }

    // Resetear formulario
    setTipoAlerta('');
    setZonaAfectada('');
    setTituloAlerta('');
    setFechaEvento('');
    setMotivoAlerta('');
    setDescripcionExtendida('');
    setFormFeedback({ tipo: 'success', mensaje: '¡Alerta publicada exitosamente en el sistema!' });
    setTimeout(() => setFormFeedback(null), 3500);
  };

  // Manejar desactivación de alerta activa (T-005)
  const handleDeleteAlert = async (id) => {
    const token = localStorage.getItem('token');
    try {
      if (token && id) {
        await fetch(`/api/alerts/${id}/deactivate`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      }
    } catch (err) {
      console.warn('Error al desactivar alerta:', err.message);
    }

    if (setAlertsData) {
      setAlertsData(currentAlerts.filter((a) => a.id !== id && a.id_alerta !== id));
    }
  };

  return (
    <div className="admin-console-card" id="admin-control-console">
      {/* ── 1. BARRA SUPERIOR AZUL OSCURA ── */}
      <div className="admin-console-topbar">
        <div className="admin-console-title-wrap">
          <img src={iconSpeedometer} alt="Consola" className="admin-console-top-img" style={{ width: '22px', height: '22px', filter: 'brightness(0) invert(1)' }} />
          <span className="admin-console-title-text">Consola de Control de Administración</span>
        </div>
      </div>

      {/* ── 2. NAVEGACIÓN POR PESTAÑAS (TABS) ── */}
      <div className="admin-console-tabs-row" role="tablist">
        <button
          type="button"
          className={`admin-console-tab ${activeTab === 'alertas' ? 'active' : ''}`}
          onClick={() => setActiveTab('alertas')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px', verticalAlign: 'middle', display: 'inline-block' }}>
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          Gestión de Alertas
        </button>
        <button
          type="button"
          className={`admin-console-tab ${activeTab === 'usuarios' ? 'active' : ''}`}
          onClick={() => setActiveTab('usuarios')}
        >
          Gestión de Usuarios
        </button>
        <button
          type="button"
          className={`admin-console-tab ${activeTab === 'reportes' ? 'active' : ''}`}
          onClick={() => setActiveTab('reportes')}
        >
          Reportes Comunidad
        </button>
        <button
          type="button"
          className={`admin-console-tab ${activeTab === 'facturacion' ? 'active' : ''}`}
          onClick={() => setActiveTab('facturacion')}
        >
          Facturación y Recibos
        </button>
      </div>

      {/* ── 3. CONTENIDO DE LAS PESTAÑAS ── */}
      <div className="admin-console-body">
        {/* ============================================================== */}
        {/* PESTAÑA 1: GESTIÓN DE ALERTAS (CAPTURA 1)                       */}
        {/* ============================================================== */}
        {activeTab === 'alertas' && (
          <div className="gestion-alertas-layout">
            {/* COLUMNA IZQUIERDA: FORMULARIO */}
            <div className="console-column console-col-left">
              <h3 className="console-section-heading">Publicar Nueva Alerta de Sistema</h3>

              {formFeedback && (
                <div className={`console-feedback-msg ${formFeedback.tipo}`}>
                  {formFeedback.mensaje}
                </div>
              )}

              <form onSubmit={handlePublishAlert} className="publish-alert-form">
                <div className="form-double-col">
                  <div className="console-form-group">
                    <label>Tipo de Alerta</label>
                    <div className="select-wrapper">
                      <select
                        value={tipoAlerta}
                        onChange={(e) => setTipoAlerta(e.target.value)}
                        className="console-select"
                      >
                        <option value="">Seleccione...</option>
                        <option value="red">Alta (Rojo)</option>
                        <option value="yellow">Media (Amarillo)</option>
                        <option value="blue">Baja (Azul)</option>
                        <option value="green">Info (Verde)</option>
                      </select>
                    </div>
                  </div>

                  <div className="console-form-group">
                    <label>Zona Afectada</label>
                    <input
                      type="text"
                      placeholder="Ej. Zona Norte"
                      value={zonaAfectada}
                      onChange={(e) => setZonaAfectada(e.target.value)}
                      className="console-input"
                    />
                  </div>
                </div>

                <div className="console-form-group">
                  <label>Título de Alerta</label>
                  <input
                    type="text"
                    placeholder="Ej. Corte de agua por mantenimiento"
                    value={tituloAlerta}
                    onChange={(e) => setTituloAlerta(e.target.value)}
                    className="console-input"
                  />
                </div>

                <div className="form-double-col">
                  <div className="console-form-group">
                    <label>Fecha del Evento (Calendario)</label>
                    <div className="date-input-container">
                      <input
                        type="date"
                        value={fechaEvento}
                        onChange={(e) => setFechaEvento(e.target.value)}
                        className="console-input date-field"
                      />
                    </div>
                  </div>

                  <div className="console-form-group">
                    <label>Hora de Inicio (AM/PM)</label>
                    <div className="time-select-grid">
                      <select
                        value={horaInicio}
                        onChange={(e) => setHoraInicio(e.target.value)}
                        className="console-select time-subselect"
                      >
                        <option value="01">01</option>
                        <option value="02">02</option>
                        <option value="03">03</option>
                        <option value="04">04</option>
                        <option value="05">05</option>
                        <option value="06">06</option>
                        <option value="07">07</option>
                        <option value="08">08</option>
                        <option value="09">09</option>
                        <option value="10">10</option>
                        <option value="11">11</option>
                        <option value="12">12</option>
                      </select>
                      <select
                        value={minutoInicio}
                        onChange={(e) => setMinutoInicio(e.target.value)}
                        className="console-select time-subselect"
                      >
                        <option value="00">00</option>
                        <option value="15">15</option>
                        <option value="30">30</option>
                        <option value="45">45</option>
                      </select>
                      <select
                        value={periodoInicio}
                        onChange={(e) => setPeriodoInicio(e.target.value)}
                        className="console-select time-subselect"
                      >
                        <option value="AM">AM</option>
                        <option value="PM">PM</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="console-form-group">
                  <label>Motivo</label>
                  <input
                    type="text"
                    placeholder="Ej. Reparación de tubería"
                    value={motivoAlerta}
                    onChange={(e) => setMotivoAlerta(e.target.value)}
                    className="console-input"
                  />
                </div>

                <div className="console-form-group">
                  <label>Descripción extendida</label>
                  <textarea
                    rows="3"
                    placeholder="Detalles de la alerta..."
                    value={descripcionExtendida}
                    onChange={(e) => setDescripcionExtendida(e.target.value)}
                    className="console-textarea"
                  />
                </div>

                <div className="console-actions-row">
                  <button type="submit" className="btn-publish-alert">
                    <svg className="clock-publish-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    Publicar Alerta
                  </button>
                </div>
              </form>
            </div>

            {/* COLUMNA DERECHA: ALERTAS ACTIVAS */}
            <div className="console-column console-col-right">
              <div className="console-right-header">
                <span className="warning-symbol-yellow">▲</span>
                <h3 className="console-section-heading">Alertas Activas en el Sistema</h3>
              </div>

              <div className="active-alerts-scroll">
                {currentAlerts.length === 0 ? (
                  <div className="console-empty-state">
                    <p>No hay alertas activas en este momento.</p>
                  </div>
                ) : (
                  currentAlerts.map((alerta) => (
                    <div key={alerta.id} className="active-alert-item-card">
                      <div className="alert-item-badge-wrap">
                        <span className={`alert-badge-pill pill-${alerta.tipo || 'blue'}`}>
                          {alerta.tipo === 'red' ? 'ROJO' : alerta.tipo === 'yellow' ? 'AMARILLO' : alerta.tipo === 'green' ? 'VERDE' : 'AZUL'}
                        </span>
                      </div>

                      <div className="alert-item-content">
                        <h4 className="alert-item-title">{alerta.titulo}</h4>
                        <div className="alert-item-meta-row">
                          <span className="alert-item-sector">
                            {alerta.tipo !== 'red' && <span className="item-triangle">▲</span>}
                            {alerta.zona}
                          </span>
                          <span className="meta-pipe">|</span>
                          <span className="alert-item-schedule">{alerta.fecha}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn-circle-delete-alert"
                        onClick={() => handleDeleteAlert(alerta.id)}
                        title="Resolver / Eliminar alerta"
                        aria-label="Eliminar alerta"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="#e02424" strokeWidth="2">
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="12" r="3" fill="#e02424" />
                        </svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* PESTAÑA 2: GESTIÓN DE USUARIOS                                  */}
        {/* ============================================================== */}
        {activeTab === 'usuarios' && (
          <div className="gestion-usuarios-layout">
            <div className="reportes-header-row">
              <div className="reportes-title-container">
                <span className="header-icon-symbol">👥</span>
                <h3 className="console-section-heading">Padrón y Cuentas de Usuarios</h3>
              </div>
            </div>

            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Nombre Completo</th>
                    <th>Número de Cuenta</th>
                    <th>Zona Asignada</th>
                    <th>Rol</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {INITIAL_USERS.map((user) => (
                    <tr key={user.id}>
                      <td className="user-name-cell">{user.nombre}</td>
                      <td className="user-account-cell">{user.cuenta}</td>
                      <td>{user.zona}</td>
                      <td>
                        <span className={`user-role-badge ${user.rol === 'Administrador' ? 'badge-admin' : 'badge-user'}`}>
                          {user.rol}
                        </span>
                      </td>
                      <td>
                        <span className="user-status-pill">
                          <span className="status-dot"></span>
                          {user.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* PESTAÑA 3: REPORTES COMUNIDAD (HU-002 INCIDENCIAS)              */}
        {/* ============================================================== */}
        {activeTab === 'reportes' && (
          <div className="reportes-comunidad-layout">
            <div className="reportes-header-row">
              <div className="reportes-title-container">
                <svg className="reportes-header-siren-svg" viewBox="0 0 42 42" fill="#0284c7" style={{ width: '24px', height: '24px', flexShrink: 0 }}>
                  <path d="M21 10.0078C28.2261 10.0078 34.084 15.8657 34.084 23.0918V32.6484C34.084 32.9965 33.9457 33.3304 33.6996 33.5765C33.4534 33.8227 33.1196 33.9609 32.7715 33.9609H9.22851C8.88041 33.9609 8.54657 33.8227 8.30043 33.5765C8.05429 33.3304 7.91601 32.9965 7.91601 32.6484V23.0918C7.91601 15.8657 13.7739 10.0078 21 10.0078ZM19.8516 2.78906H22.1484C22.2355 2.78906 22.3189 2.82363 22.3804 2.88517C22.442 2.9467 22.4766 3.03016 22.4766 3.11719V7.05469C22.4766 7.14171 22.442 7.22517 22.3804 7.28671C22.3189 7.34824 22.2355 7.38281 22.1484 7.38281H19.8516C19.7645 7.38281 19.6811 7.34824 19.6195 7.28671C19.558 7.22517 19.5234 7.14171 19.5234 7.05469V3.11719C19.5234 3.03016 19.558 2.9467 19.6195 2.88517C19.6811 2.82363 19.7645 2.78906 19.8516 2.78906ZM7.27001 7.86105C7.30048 7.83055 7.33667 7.80634 7.37651 7.78983C7.41634 7.77332 7.45904 7.76482 7.50216 7.76482C7.54528 7.76482 7.58798 7.77332 7.62781 7.78983C7.66764 7.80634 7.70383 7.83055 7.73431 7.86105L10.5184 10.6452C10.5799 10.7067 10.6145 10.7902 10.6145 10.8771C10.6145 10.9641 10.5799 11.0476 10.5184 11.1091L8.89423 12.7333C8.8327 12.7948 8.74927 12.8293 8.66228 12.8293C8.5753 12.8293 8.49187 12.7948 8.43034 12.7333L5.6462 9.94916C5.58471 9.88763 5.55017 9.8042 5.55017 9.71722C5.55017 9.63023 5.58471 9.5468 5.6462 9.48527L7.27042 7.86105H7.27001ZM34.7341 7.86105L36.3583 9.48527C36.4197 9.54679 36.4541 9.63013 36.4541 9.71701C36.4541 9.8039 36.4197 9.88724 36.3583 9.94875L33.5742 12.7337C33.5437 12.7642 33.5075 12.7884 33.4677 12.8049C33.4278 12.8214 33.3851 12.8299 33.342 12.8299C33.2989 12.8299 33.2562 12.8214 33.2163 12.8049C33.1765 12.7884 33.1403 12.7642 33.1099 12.7337L31.4856 11.1095C31.4551 11.079 31.4309 11.0428 31.4144 11.003C31.3979 10.9632 31.3894 10.9205 31.3894 10.8773C31.3894 10.8342 31.3979 10.7915 31.4144 10.7517C31.4309 10.7119 31.4551 10.6757 31.4856 10.6452L34.2702 7.86105C34.3317 7.79957 34.4151 7.76503 34.5021 7.76503C34.5891 7.76503 34.6725 7.79957 34.7341 7.86105ZM7.87499 36.5859H34.125C34.4731 36.5859 34.8069 36.7242 35.0531 36.9704C35.2992 37.2165 35.4375 37.5503 35.4375 37.8984V38.8828C35.4375 38.9698 35.4029 39.0533 35.3414 39.1148C35.2798 39.1764 35.1964 39.2109 35.1094 39.2109H6.89061C6.80359 39.2109 6.72013 39.1764 6.65859 39.1148C6.59706 39.0533 6.56249 38.9698 6.56249 38.8828V37.8984C6.56249 37.5503 6.70077 37.2165 6.94691 36.9704C7.19305 36.7242 7.52689 36.5859 7.87499 36.5859ZM13.9453 23.584V33.9609H16.5703V23.584H13.9453Z" />
                </svg>
                <h3 className="console-section-heading">Reportes de Falla Recibidos</h3>
              </div>

              <div className="reportes-filter-wrap">
                <svg className="search-glass-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  placeholder="Filtrar reportes..."
                  value={filtroReportes}
                  onChange={(e) => setFiltroReportes(e.target.value)}
                  className="reportes-search-input"
                />
              </div>
            </div>

            <div className="reportes-cards-grid">
              {filteredReports.length === 0 ? (
                <div className="console-empty-state" style={{ gridColumn: '1 / -1' }}>
                  <p>No se encontraron reportes comunitarios con ese criterio de búsqueda.</p>
                </div>
              ) : (
                filteredReports.map((report) => (
                  <div key={report.id} className="report-community-card">
                    <div className="report-card-top-row">
                      <span className={`report-category-pill pill-${report.badgeColor}`}>
                        {report.categoria}
                      </span>
                      <span className="report-date-text">{report.fechaHora}</span>
                    </div>

                    <div className="report-card-info-block">
                      <p className="report-text-detail">
                        <strong>Detalle:</strong> {report.detalle}
                      </p>
                      <p className="report-text-location">
                        <span className="report-triangle-icon">▲</span>
                        <strong>Ubicación:</strong> {report.ubicacion}
                      </p>
                      <p className="report-text-contact">
                        <strong>Contacto:</strong> {report.contacto}
                      </p>
                    </div>

                    <div className="report-card-bottom-row">
                      <button
                        type="button"
                        className="btn-resolve-report"
                        onClick={() => handleResolveReport(report.id)}
                      >
                        <svg className="resolve-check-svg" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="8 12 11 15 16 9" />
                        </svg>
                        Resolver / Eliminar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* PESTAÑA 4: FACTURACIÓN Y RECIBOS                                */}
        {/* ============================================================== */}
        {activeTab === 'facturacion' && (
          <FacturacionPanel />
        )}
      </div>
    </div>
  );
}
