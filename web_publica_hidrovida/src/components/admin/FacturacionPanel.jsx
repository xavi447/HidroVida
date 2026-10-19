import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import './FacturacionPanel.css';

// ── Helpers ──────────────────────────────────────────────────────────────────

const getToken = () => localStorage.getItem('token');

export default function FacturacionPanel() {
  // ── Form state ──
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [periodo, setPeriodo] = useState(currentPeriod());
  const [lecturaAnterior, setLecturaAnterior] = useState('');
  const [lecturaActual, setLecturaActual] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState(null); // { tipo:'success'|'error', texto }

  // ── Lista de recibos ──
  const [recibos, setRecibos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // ── Estadísticas ──
  const stats = React.useMemo(() => {
    const total = recibos.length;
    const pagados = recibos.filter(r => r.estado === 'Pagado').length;
    const pendientes = recibos.filter(r => r.estado === 'Pendiente').length;
    const recaudado = recibos
      .filter(r => r.estado === 'Pagado')
      .reduce((sum, r) => sum + Number(r.total), 0);
    return { total, pagados, pendientes, recaudado };
  }, [recibos]);

  // ── Cargar recibos ──
  const loadRecibos = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/receipts', {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const data = await res.json();
      setRecibos(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError('No se pudo cargar la lista de recibos. Verifica que el servidor esté activo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecibos();
  }, [loadRecibos]);

  // ── Prellenar lectura anterior automáticamente ──
  const handleCuentaBlur = async () => {
    const cuenta = numeroCuenta.trim();
    if (!cuenta) return;
    try {
      const res = await fetch(`/api/accounts/${encodeURIComponent(cuenta)}/last-reading`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ultima_lectura !== undefined) {
          setLecturaAnterior(String(data.ultima_lectura));
        }
      }
    } catch (_) { /* silencioso */ }
  };

  // ── Generar recibo ──
  const handleGenerar = async (e) => {
    e.preventDefault();
    setFormMsg(null);

    // Validación mínima en cliente
    if (!numeroCuenta.trim()) {
      setFormMsg({ tipo: 'error', texto: 'El número de cuenta es obligatorio.' });
      return;
    }
    if (!periodo || !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
      setFormMsg({ tipo: 'error', texto: 'El período debe tener el formato YYYY-MM.' });
      return;
    }
    if (lecturaAnterior === '' || lecturaActual === '') {
      setFormMsg({ tipo: 'error', texto: 'Las lecturas anterior y actual son obligatorias.' });
      return;
    }
    if (Number(lecturaActual) < Number(lecturaAnterior)) {
      setFormMsg({ tipo: 'error', texto: 'La lectura actual no puede ser menor que la anterior.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/receipts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({
          numero_cuenta: numeroCuenta.trim(),
          periodo: periodo.trim(),
          lectura_anterior: Number(lecturaAnterior),
          lectura_actual: Number(lecturaActual)
        })
      });

      const data = await res.json();

      if (res.status === 201) {
        const r = data.recibo;
        setFormMsg({
          tipo: 'success',
          texto: `✅ Recibo generado — Consumo: ${fmt(r.consumo)} m³ | Total: $${fmt(r.total)}`
        });
        // Limpiar form (mantener cuenta para facilitar varios períodos)
        setPeriodo(currentPeriod());
        setLecturaAnterior(String(r.lectura_actual)); // prellenar para próximo mes
        setLecturaActual('');
        loadRecibos(); // refrescar tabla
      } else if (res.status === 409) {
        setFormMsg({ tipo: 'error', texto: `⚠️ Ya existe un recibo para "${numeroCuenta}" en el período "${periodo}".` });
      } else if (res.status === 404) {
        setFormMsg({ tipo: 'error', texto: `La cuenta "${numeroCuenta}" no existe en el sistema.` });
      } else {
        const msg = data?.details?.join(' | ') || data?.error || 'Error al generar el recibo.';
        setFormMsg({ tipo: 'error', texto: msg });
      }
    } catch (err) {
      setFormMsg({ tipo: 'error', texto: 'No se pudo conectar con el servidor.' });
    } finally {
      setSubmitting(false);
      setTimeout(() => setFormMsg(null), 5000);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="facturacion-panel">

      {/* ── ESTADÍSTICAS ── */}
      <div className="fac-stats-row">
        <div className="fac-stat-card">
          <span className="fac-stat-label">Recibos Emitidos</span>
          <span className="fac-stat-value">{stats.total}</span>
        </div>
        <div className="fac-stat-card">
          <span className="fac-stat-label">Pagados</span>
          <span className="fac-stat-value fac-green">
            {stats.pagados}
            {stats.total > 0 && <small> ({Math.round((stats.pagados / stats.total) * 100)}%)</small>}
          </span>
        </div>
        <div className="fac-stat-card">
          <span className="fac-stat-label">Pendientes</span>
          <span className="fac-stat-value fac-red">{stats.pendientes}</span>
        </div>
        <div className="fac-stat-card">
          <span className="fac-stat-label">Recaudado</span>
          <span className="fac-stat-value fac-blue">${fmt(stats.recaudado)}</span>
        </div>
      </div>

      {/* ── LAYOUT PRINCIPAL: FORMULARIO + TABLA ── */}
      <div className="fac-main-layout">

        {/* ── FORMULARIO GENERAR RECIBO ── */}
        <div className="fac-form-card">
          <h3 className="fac-card-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="fac-title-icon">
              <rect x="5" y="2" width="14" height="20" rx="2" />
              <line x1="9" y1="7" x2="15" y2="7" />
              <line x1="9" y1="11" x2="15" y2="11" />
              <line x1="9" y1="15" x2="12" y2="15" />
            </svg>
            Generar Nuevo Recibo
          </h3>

          {formMsg && (
            <div className={`fac-feedback fac-feedback-${formMsg.tipo}`}>
              {formMsg.texto}
            </div>
          )}

          <form onSubmit={handleGenerar} className="fac-form">
            <div className="fac-form-group">
              <label>Número de Cuenta</label>
              <input
                type="text"
                className="fac-input"
                placeholder="Ej. 0000-000001-000-0"
                value={numeroCuenta}
                onChange={e => setNumeroCuenta(e.target.value)}
                onBlur={handleCuentaBlur}
                disabled={submitting}
              />
              <small className="fac-hint">Al salir del campo se autocompleta la lectura anterior.</small>
            </div>

            <div className="fac-form-group">
              <label>Período</label>
              <input
                type="month"
                className="fac-input"
                value={periodo}
                onChange={e => setPeriodo(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="fac-form-row">
              <div className="fac-form-group">
                <label>Lectura Anterior (m³)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="fac-input"
                  placeholder="0"
                  value={lecturaAnterior}
                  onChange={e => setLecturaAnterior(e.target.value)}
                  disabled={submitting}
                />
              </div>
              <div className="fac-form-group">
                <label>Lectura Actual (m³)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="fac-input"
                  placeholder="0"
                  value={lecturaActual}
                  onChange={e => setLecturaActual(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            {/* Preview de consumo en tiempo real */}
            {lecturaAnterior !== '' && lecturaActual !== '' && Number(lecturaActual) >= Number(lecturaAnterior) && (
              <div className="fac-preview">
                <span>Consumo estimado: <strong>{fmt(Number(lecturaActual) - Number(lecturaAnterior))} m³</strong></span>
                <span>Total estimado: <strong>${fmt((Number(lecturaActual) - Number(lecturaAnterior)) * 0.35 + 5)}</strong></span>
              </div>
            )}

            <button
              type="submit"
              className="fac-btn-generar"
              disabled={submitting}
            >
              {submitting ? (
                <><span className="fac-spinner" /> Generando...</>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}>
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  Generar Recibo
                </>
              )}
            </button>
          </form>
        </div>

        {/* ── TABLA DE RECIBOS ── */}
        <div className="fac-table-card">
          <div className="fac-table-header">
            <h3 className="fac-card-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="fac-title-icon">
                <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
              Recibos Emitidos
            </h3>
            <button className="fac-btn-refresh" onClick={loadRecibos} title="Recargar" disabled={loading}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 16, height: 16 }}>
                <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.95" />
              </svg>
            </button>
          </div>

          {loading ? (
            <div className="fac-loading">
              <span className="fac-spinner fac-spinner-lg" /> Cargando recibos...
            </div>
          ) : loadError ? (
            <div className="fac-error-state">
              <p>{loadError}</p>
              <button className="fac-btn-retry" onClick={loadRecibos}>Reintentar</button>
            </div>
          ) : recibos.length === 0 ? (
            <div className="fac-empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" style={{ width: 48, height: 48 }}>
                <rect x="5" y="2" width="14" height="20" rx="2" />
                <line x1="9" y1="7" x2="15" y2="7" />
                <line x1="9" y1="11" x2="15" y2="11" />
                <line x1="9" y1="15" x2="12" y2="15" />
              </svg>
              <p>No hay recibos emitidos aún.</p>
              <small>Genera el primer recibo usando el formulario.</small>
            </div>
          ) : (
            <div className="fac-table-wrapper">
              <table className="fac-table">
                <thead>
                  <tr>
                    <th>Cuenta</th>
                    <th>Período</th>
                    <th>Consumo</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Emisión</th>
                  </tr>
                </thead>
                <tbody>
                  {recibos.map(r => (
                    <tr key={r.id_recibo}>
                      <td className="fac-td-account">{r.numero_cuenta}</td>
                      <td>{r.periodo}</td>
                      <td>{fmt(r.consumo)} m³</td>
                      <td className="fac-td-total">${fmt(r.total)}</td>
                      <td>
                        <span className={`fac-estado-pill ${r.estado === 'Pagado' ? 'fac-pagado' : 'fac-pendiente'}`}>
                          {r.estado}
                        </span>
                      </td>
                      <td className="fac-td-fecha">
                        {new Date(r.fecha_emision).toLocaleDateString('es-SV')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
