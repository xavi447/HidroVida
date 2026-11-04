import React, { useState, useEffect, useCallback } from 'react';
import './FacturacionPanel.css';
import './GenerateInvoice.css';
import GenerateInvoiceForm from './GenerateInvoiceForm';
import IssuedInvoicesList from './IssuedInvoicesList';
import { printReceipt } from '../../utils/receiptPrinter';

const getToken = () => localStorage.getItem('token');

export default function FacturacionPanel() {
  const [recibos, setRecibos] = useState([]);
  const [loading, setLoading] = useState(false);

  // Cargar facturas/recibos desde la base de datos backend
  const loadRecibos = useCallback(async () => {
    setLoading(true);
    const token = getToken();

    try {
      if (token) {
        const res = await fetch('/api/receipts', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            // Normalizar formato DTO recibido
            const mapped = data.map(r => ({
              id: r.id_recibo || r.id,
              id_recibo: r.id_recibo,
              cuenta: r.cuenta_id ? `#${r.cuenta_id}` : (r.numero_cuenta ? `#${r.numero_cuenta.slice(-4)}` : `#${r.id}`),
              numero_cuenta: r.numero_cuenta,
              idDisplay: r.cuenta_id ? `#${r.cuenta_id}` : (r.numero_cuenta ? `#${r.numero_cuenta.slice(-4)}` : `#${r.id}`),
              titular: r.titular || r.nombre || 'Usuario Registrado',
              periodo: r.periodo,
              lectura_anterior: Number(r.lectura_anterior || 0),
              lectura_actual: Number(r.lectura_actual || 0),
              consumo: Number(r.consumo || 0),
              total: Number(r.total || 0),
              estado: r.estado || 'Emitido',
              fecha_emision: r.fecha_emision
            }));
            setRecibos(mapped);
          }
        }
      }
    } catch (err) {
      console.warn('Error al cargar recibos emitidos desde la API:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecibos();
  }, [loadRecibos]);

  // Al emitir un nuevo recibo en GenerateInvoiceForm, se inserta inmediatamente arriba
  const handleReceiptGenerated = (nuevoRecibo) => {
    setRecibos(prev => [nuevoRecibo, ...prev]);
  };

  const handleDeleteRecibo = (id) => {
    if (window.confirm('¿Está seguro de que desea eliminar este recibo emitido?')) {
      setRecibos(prev => prev.filter(r => r.id !== id && r.id_recibo !== id));
    }
  };

  const handlePrintRecibo = (inv) => {
    printReceipt(inv);
  };

  return (
    <div className="facturacion-panel-layout">
      {/* ── COLUMNA IZQUIERDA: FORMULARIO GENERAR RECIBO ── */}
      <div className="fac-column-left">
        <GenerateInvoiceForm onReceiptGenerated={handleReceiptGenerated} />
      </div>

      {/* ── COLUMNA DERECHA: LISTADO DE RECIBOS EMITIDOS ── */}
      <div className="fac-column-right">
        <IssuedInvoicesList
          invoices={recibos}
          isLoading={loading}
          onDeleteInvoice={handleDeleteRecibo}
          onPrintInvoice={handlePrintRecibo}
        />
      </div>
    </div>
  );
}
