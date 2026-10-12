import React, { useState, useContext } from 'react';
import { DataContext } from '../../App';
import './AdminControlConsole.css';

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

  // Manejar resolución / eliminación de reporte de falla
  const handleResolveReport = (id) => {
    setReportes((prev) => prev.filter((r) => r.id !== id));
  };

  // Filtrado de reportes
  const filteredReports = reportes.filter((r) => {
    const q = filtroReportes.toLowerCase();
    return (
      r.categoria.toLowerCase().includes(q) ||
      r.detalle.toLowerCase().includes(q) ||
      r.ubicacion.toLowerCase().includes(q) ||
      r.contacto.toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-console-card" id="admin-control-console">
      {/* ── 1. BARRA SUPERIOR AZUL OSCURA ── */}
      <div className="admin-console-topbar">
        <div className="admin-console-title-wrap">
          <svg className="admin-console-top-icon" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14.5v-3.08c1.78-.45 3.12-1.9 3.42-3.72l-1.97-.33c-.22 1.32-1.2 2.33-2.45 2.55v-2.01c.58-.2 1.05-.62 1.3-1.18l-1.84-.77c-.1.24-.29.43-.53.51V7.5h-2v1.07c-.24-.08-.43-.27-.53-.51l-1.84.77c.25.56.72.98 1.3 1.18v2.01c-1.25-.22-2.23-1.23-2.45-2.55l-1.97.33c.3 1.82 1.64 3.27 3.42 3.72v3.08H7v2h10v-2h-4z" />
          </svg>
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
        {/* PESTAÑA 3: REPORTES COMUNIDAD (CAPTURA 2)                       */}
        {/* ============================================================== */}
        {activeTab === 'reportes' && (
          <div className="reportes-comunidad-layout">
            <div className="reportes-header-row">
              <div className="reportes-title-container">
                <span className="header-icon-symbol siren-blue">🚨</span>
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
                        <svg className="resolve-circle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="9" />
                          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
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
          <div className="gestion-facturacion-layout">
            <div className="reportes-header-row">
              <div className="reportes-title-container">
                <span className="header-icon-symbol">💳</span>
                <h3 className="console-section-heading">Control de Facturación y Recibos</h3>
              </div>
            </div>

            <div className="billing-summary-cards">
              <div className="billing-mini-card">
                <span className="billing-mini-label">Recibos Emitidos (Mes)</span>
                <span className="billing-mini-value">1,248</span>
              </div>
              <div className="billing-mini-card">
                <span className="billing-mini-label">Pagados</span>
                <span className="billing-mini-value" style={{ color: '#16a34a' }}>982 (78.6%)</span>
              </div>
              <div className="billing-mini-card">
                <span className="billing-mini-label">Pendientes / En Mora</span>
                <span className="billing-mini-value" style={{ color: '#dc2626' }}>266</span>
              </div>
              <div className="billing-mini-card">
                <span className="billing-mini-label">Recaudación Acumulada</span>
                <span className="billing-mini-value" style={{ color: '#0284c7' }}>$14,976.00</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
