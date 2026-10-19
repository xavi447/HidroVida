import React, { useState, useMemo } from 'react';
import './GenerateInvoice.css';
import iconLupa from '../../assets/Lupa de busqueda.svg';
import iconRecibo from '../../assets/Icon-recibo.svg';
import iconPrint from '../../assets/cil_print.svg';

const fmt = (val) =>
  Number(val || 0).toLocaleString('es-SV', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const IssuedInvoicesList = ({
  invoices = [],
  isLoading = false,
  onDeleteInvoice,
  onPrintInvoice
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Filtrado cronológico y reactivo de recibos emitidos (CA-05, T-003)
  const filteredInvoices = useMemo(() => {
    // Asegurar orden cronológico descendente (los más recientes primero)
    const sorted = [...invoices].sort((a, b) => {
      const dateA = a.fecha_emision ? new Date(a.fecha_emision).getTime() : (b.id || 0);
      const dateB = b.fecha_emision ? new Date(b.fecha_emision).getTime() : (a.id || 0);
      return dateB - dateA;
    });

    if (!searchTerm.trim()) return sorted;

    const q = searchTerm.toLowerCase();
    return sorted.filter(inv =>
      (inv.idDisplay && inv.idDisplay.toLowerCase().includes(q)) ||
      (inv.cuenta && inv.cuenta.toLowerCase().includes(q)) ||
      (inv.numero_cuenta && inv.numero_cuenta.toLowerCase().includes(q)) ||
      (inv.titular && inv.titular.toLowerCase().includes(q)) ||
      (inv.nombre && inv.nombre.toLowerCase().includes(q)) ||
      (inv.periodo && inv.periodo.toLowerCase().includes(q)) ||
      (inv.estado && inv.estado.toLowerCase().includes(q))
    );
  }, [invoices, searchTerm]);

  // Manejador del estado visual del badge ("Emitido", "Pendiente de pago", "Pagado", etc.)
  const getStatusBadge = (estado) => {
    const raw = String(estado || 'Emitido').toLowerCase();
    if (raw.includes('pagado')) {
      return <span className="inv-status-pill inv-status-pagado">Pagado</span>;
    }
    if (raw.includes('pendiente')) {
      return <span className="inv-status-pill inv-status-pendiente">Pendiente de pago</span>;
    }
    return <span className="inv-status-pill inv-status-emitido">Emitido</span>;
  };

  return (
    <div className="issued-invoices-card">
      <div className="issued-invoices-header">
        <div className="issued-invoices-title-group">
          <img src={iconRecibo} alt="" className="issued-header-icon" />
          <h3 className="issued-header-title">Recibos Emitidos</h3>
        </div>

        <div className="issued-search-box">
          <img src={iconLupa} alt="Buscar" className="issued-search-icon" />
          <input
            type="text"
            placeholder="Buscar recibo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="issued-search-input"
          />
        </div>
      </div>

      <div className="issued-table-slider">
        {isLoading ? (
          <div className="issued-loading-wrap">
            <span className="inv-spinner inv-spinner-blue inv-spinner-lg"></span>
            <span>Cargando catálogo de facturas...</span>
          </div>
        ) : (
          <table className="issued-table">
            <thead>
              <tr>
                <th>Cuenta</th>
                <th>Usuario / Titular</th>
                <th>Período</th>
                <th>Lecturas (Ant / Act)</th>
                <th>Consumo</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="8" className="issued-empty-state-cell">
                    {searchTerm
                      ? 'No se encontraron recibos emitidos con ese criterio.'
                      : 'No hay recibos emitidos aún. Utilice el formulario para generar la primera factura.'}
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv, index) => {
                  const accountDisplay = inv.idDisplay || (inv.numero_cuenta ? `#${inv.numero_cuenta.slice(-4)}` : `#${inv.id || index + 1}`);
                  const userName = inv.titular || inv.nombre || 'Usuario Registrado';
                  const readings = inv.lectura_anterior !== undefined && inv.lectura_actual !== undefined
                    ? `${fmt(inv.lectura_anterior)} / ${fmt(inv.lectura_actual)} m³`
                    : '--';

                  return (
                    <tr key={inv.id || inv.id_recibo || index}>
                      {/* Número de cuenta */}
                      <td className="td-account-id font-bold">
                        {accountDisplay}
                      </td>

                      {/* Nombre del usuario */}
                      <td className="td-user-name" title={userName}>
                        {userName}
                      </td>

                      {/* Período facturado */}
                      <td>
                        <span className="td-period-pill">
                          {inv.periodo}
                        </span>
                      </td>

                      {/* Lecturas */}
                      <td className="td-readings">
                        {readings}
                      </td>

                      {/* Consumo en m³ */}
                      <td className="td-consumption">
                        {fmt(inv.consumo)} m³
                      </td>

                      {/* Monto total */}
                      <td className="td-total-price">
                        ${fmt(inv.total)}
                      </td>

                      {/* Distintivo visual de estado */}
                      <td>
                        {getStatusBadge(inv.estado)}
                      </td>

                      {/* Acciones */}
                      <td>
                        <div className="td-actions-wrap">
                          <button
                            type="button"
                            className="btn-inv-circle-action btn-inv-print"
                            title="Imprimir / Ver Recibo"
                            onClick={() => onPrintInvoice && onPrintInvoice(inv)}
                          >
                            <img src={iconPrint} alt="Imprimir" />
                          </button>
                          
                          <button
                            type="button"
                            className="btn-inv-circle-action btn-inv-delete"
                            title="Eliminar Recibo"
                            onClick={() => onDeleteInvoice && onDeleteInvoice(inv.id || inv.id_recibo)}
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              <line x1="10" y1="11" x2="10" y2="17" />
                              <line x1="14" y1="11" x2="14" y2="17" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default IssuedInvoicesList;
