import React from 'react';
import './InvoicesPanel.css';
import invoiceIcon from '../assets/Pago.svg';
import payIcon from '../assets/pagar recibos.svg';
import printIcon from '../assets/cil_print.svg';
import { printReceipt } from '../utils/receiptPrinter';

const getMonthName = (date) => {
  const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  return months[date.getMonth()];
};

const InvoiceStatusBadge = ({ status }) => {
  const isPaid = (status || '').toLowerCase() === 'pagado';
  const badgeClass = isPaid ? 'badge-paid' : 'badge-pending';

  return (
    <span className={`invoice-badge ${badgeClass}`}>
      {status || 'Pendiente'}
    </span>
  );
};

const InvoicesPanel = () => {
  const [invoices, setInvoices] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [payingId, setPayingId] = React.useState(null);
  const [paidSuccess, setPaidSuccess] = React.useState(false);

  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  const fetchReceipts = React.useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    fetch('/api/receipts/me', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const mapped = data.map(r => ({
            id: r.id || r.id_recibo,
            date: r.fecha_emision ? new Date(r.fecha_emision) : new Date(),
            periodo: r.periodo,
            status: r.estado || 'Pendiente',
            medicionAnterior: r.lectura_anterior,
            medicionActual: r.lectura_actual,
            consumoNeto: r.consumo,
            totalFacturado: r.total
          }));
          setInvoices(mapped);
        }
      })
      .catch(err => console.warn('Error al obtener mis recibos:', err.message))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    fetchReceipts();
  }, [fetchReceipts]);

  const handlePay = async (id) => {
    setPayingId(id);
    const token = localStorage.getItem('token');
    try {
      if (token) {
        await fetch(`/api/receipts/${id}/pay`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: 'Pagado' } : inv));
      setPaidSuccess(true);
      setTimeout(() => setPaidSuccess(false), 3000);
    } catch (err) {
      console.warn('Error al pagar recibo:', err);
    } finally {
      setPayingId(null);
    }
  };

  const handlePrint = (inv) => {
    printReceipt(inv);
  };

  if (!invoices || invoices.length === 0) {
    return (
      <div className="invoices-panel-container">
        <div className="empty-invoices-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          <p>No tienes recibos generados aún.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="invoices-panel-container">
      {paidSuccess && (
        <div style={{
          backgroundColor: '#f0fdf4',
          border: '1px solid #86efac',
          color: '#166534',
          padding: '12px',
          borderRadius: '8px',
          marginBottom: '15px',
          fontWeight: 'bold',
          textAlign: 'center'
        }}>
          ¡Pago de recibo procesado exitosamente!
        </div>
      )}
      {invoices.map((invoice) => {
        const isCurrentMonth = invoice.date.getMonth() === currentMonth && invoice.date.getFullYear() === currentYear;
        const cardClass = isCurrentMonth ? 'invoice-card current-invoice' : 'invoice-card';
        const monthName = getMonthName(invoice.date);
        const isPaid = invoice.status.toLowerCase() === 'pagado';

        return (
          <div key={invoice.id} className={cardClass}>
            <div className="invoice-content-left">
              <div className="invoice-header">
                <div className="invoice-title-row">
                  <div className="invoice-icon">
                    <img src={invoiceIcon} alt="Recibo" width="28" height="28" />
                  </div>
                  <h3>{isCurrentMonth ? 'Mi último recibo de agua' : `Recibo de agua - ${monthName}`}</h3>
                  <InvoiceStatusBadge status={invoice.status} />
                </div>
                <p className="invoice-subtitle">
                  Se ha emitido su último recibo correspondiente al mes de <strong>{monthName}</strong>
                </p>
              </div>

              <div className="invoice-details">
                <div className="detail-row">
                  <span className="detail-label">Medición anterior:</span>
                  <span className="detail-value">{invoice.medicionAnterior}m³</span>
                  <span className="detail-label">Medición actual:</span>
                  <span className="detail-value">{invoice.medicionActual}m³</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Consumo Neto:</span>
                  <span className="detail-value">{invoice.consumoNeto}m³</span>
                  <span className="detail-label">Total facturado:</span>
                  <span className="detail-value highlight-price">${invoice.totalFacturado.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="invoice-actions-right">
              <button 
                className="btn-pay" 
                onClick={(e) => e.preventDefault()}
                style={{ cursor: 'default' }}
              >
                <img src={payIcon} alt="Pagar" width="20" height="20" />
                Pagar Recibo
              </button>
              <button className="btn-print" onClick={() => handlePrint(invoice)}>
                <img src={printIcon} alt="Imprimir" width="20" height="20" />
                Imprimir Recibo
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default InvoicesPanel;
