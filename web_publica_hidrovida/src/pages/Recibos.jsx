import React from 'react';
import InvoicesPanel from '../components/InvoicesPanel';
import InvoiceHistory from '../components/InvoiceHistory';

const Recibos = () => {
  return (
    <div className="recibos-page" style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      <div className="recibos-header" style={{ marginBottom: '20px' }}>
        <h1 style={{ color: '#1e293b', fontSize: '28px', fontWeight: 'bold' }}>Gestión de Recibos</h1>
        <p style={{ color: '#64748b' }}>Consulta tu recibo actual, realiza pagos en línea y revisa tu historial de facturación.</p>
      </div>

      <InvoicesPanel />
      <div style={{ marginTop: '30px' }}>
        <InvoiceHistory />
      </div>
    </div>
  );
};

export default Recibos;
