/**
 * Utilidad para impresión de recibos de consumo mensual de HidroVida
 * Renderiza la plantilla oficial térmica/monospace con los datos dinámicos de la factura.
 */

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

/**
 * Escapa caracteres especiales HTML para prevenir XSS (CWE-79/CWE-80).
 * Convierte <, >, &, ", ' en sus entidades HTML seguras.
 * @param {string} str - Cadena a sanitizar
 * @returns {string} Cadena con entidades HTML escapadas
 */
const escapeHtml = (str) => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Normaliza el formato del período (ej. "2026-03" -> "Marzo" o "Marzo")
 */
export const formatPeriodoDisplay = (periodoRaw) => {
  if (!periodoRaw) return 'Marzo';
  const str = String(periodoRaw).trim();
  if (str.includes('-')) {
    const parts = str.split('-');
    const m = Number.parseInt(parts[1], 10);
    if (!Number.isNaN(m) && m >= 1 && m <= 12) {
      return MESES[m - 1];
    }
  }
  return str;
};

/**
 * Formatea la fecha de emisión en formato salvadoreño: "DD/MM/YYYY, hh:mm a. m."
 */
export const formatFechaEmision = (fechaRaw) => {
  try {
    const d = fechaRaw ? new Date(fechaRaw) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toLocaleString('es-SV');
    return d.toLocaleString('es-SV', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return new Date().toLocaleDateString('es-SV');
  }
};

/**
 * Genera el documento HTML completo para la plantilla de impresión.
 * Todos los valores dinámicos se escapan con escapeHtml() para prevenir XSS almacenado.
 */
export const generateReceiptHtml = (inv = {}) => {
  // Factura No.
  const idNum = inv.id_recibo || inv.id || 1;
  const facturaNo = escapeHtml(`HVR-${idNum}`);

  // No. Cuenta / ID
  let cuentaDisplay = '#1';
  if (inv.idDisplay) {
    cuentaDisplay = inv.idDisplay;
  } else if (inv.cuenta) {
    cuentaDisplay = inv.cuenta.startsWith('#') ? inv.cuenta : `#${inv.cuenta}`;
  } else if (inv.cuenta_id) {
    cuentaDisplay = `#${inv.cuenta_id}`;
  } else if (inv.numero_cuenta) {
    const cleanDigits = String(inv.numero_cuenta).replace(/\D/g, '');
    cuentaDisplay = cleanDigits.length > 0 ? `#${cleanDigits.slice(-4)}` : `#${idNum}`;
  } else {
    cuentaDisplay = `#${idNum}`;
  }
  cuentaDisplay = escapeHtml(cuentaDisplay);

  // Nombre de usuario / Titular
  let nombreUsuario = inv.titular || inv.nombre_usuario || inv.nombre_completo || inv.nombre;
  if (!nombreUsuario) {
    try {
      const stored = localStorage.getItem('user');
      if (stored) {
        const u = JSON.parse(stored);
        nombreUsuario = u.nombre || u.nombre_completo;
      }
    } catch {}
  }
  if (!nombreUsuario) {
    nombreUsuario = 'Usuario';
  }
  nombreUsuario = escapeHtml(nombreUsuario);

  // Periodo Facturado
  const periodo = escapeHtml(formatPeriodoDisplay(inv.periodo));

  // Fecha de Emisión
  const fechaEmision = escapeHtml(formatFechaEmision(inv.fecha_emision || inv.date));

  // Estado
  const estadoRaw = inv.estado || inv.status || 'Pendiente';
  const estadoNorm = escapeHtml(String(estadoRaw).charAt(0).toUpperCase() + String(estadoRaw).slice(1).toLowerCase());

  // Lecturas
  const lecturaAntNum = Number(inv.lectura_anterior !== undefined ? inv.lectura_anterior : (inv.medicionAnterior || 0));
  const lecturaActNum = Number(inv.lectura_actual !== undefined ? inv.lectura_actual : (inv.medicionActual || 0));
  const consumoNum = Number(inv.consumo !== undefined ? inv.consumo : (inv.consumoNeto || Math.max(0, lecturaActNum - lecturaAntNum)));

  const lecturaAnt = lecturaAntNum.toFixed(2);
  const lecturaAct = lecturaActNum.toFixed(2);
  const consumo = consumoNum.toFixed(2);

  // Cuota Base y Costo Consumo
  const cuotaBaseNum = Number(inv.cuota_base !== undefined ? inv.cuota_base : (inv.cuotaBase || 4.50));
  const precioM3Num = 1.50;
  const costoConsumoNum = Number(inv.costo_consumo !== undefined ? inv.costo_consumo : (consumoNum * precioM3Num));
  const rawTotal = Number(inv.total !== undefined ? inv.total : (inv.totalFacturado !== undefined ? inv.totalFacturado : 0));
  const calculatedTotal = cuotaBaseNum + costoConsumoNum;
  const totalNum = rawTotal > 0 ? rawTotal : calculatedTotal;

  const cuotaBase = cuotaBaseNum.toFixed(2);
  const precioM3 = precioM3Num.toFixed(2);
  const costoConsumo = costoConsumoNum.toFixed(2);
  const total = totalNum.toFixed(2);

  // Mensaje final según estado
  let footerHtml = '';
  if (estadoNorm.toLowerCase() === 'pagado') {
    footerHtml = `
      <span class="note-tag note-tag-paid">Pagado:</span>
      <span class="note-text">Este recibo ha sido cancelado exitosamente.</span>
    `;
  } else if (estadoNorm.toLowerCase() === 'vencido') {
    footerHtml = `
      <span class="note-tag" style="color: #991b1b;">Vencido:</span>
      <span class="note-text">Recibo vencido, favor cancelar a la brevedad.</span>
    `;
  } else {
    footerHtml = `
      <span class="note-tag note-tag-pending">Pendiente de Pago:</span>
      <span class="note-text">El usuario debe pagar este recibo.</span>
    `;
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Imprimir Recibo - HidroVida</title>
  <style>
    @page {
      size: auto;
      margin: 8mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 24px;
      background-color: #f8fafc;
      font-family: 'Courier New', Courier, monospace;
      color: #0f172a;
      display: flex;
      justify-content: center;
    }
    .receipt-container {
      width: 100%;
      max-width: 380px;
      background: #ffffff;
      padding: 24px 20px;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
    }
    @media print {
      body {
        background-color: #ffffff;
        padding: 0;
      }
      .receipt-container {
        border: none;
        box-shadow: none;
        max-width: 100%;
        padding: 0;
      }
    }
    .header {
      text-align: center;
      margin-bottom: 14px;
    }
    .brand {
      color: #0066ff;
      font-size: 24px;
      font-weight: 700;
      margin: 0 0 6px 0;
      letter-spacing: 0.5px;
    }
    .sub-brand {
      font-size: 13px;
      color: #334155;
      margin: 2px 0;
    }
    .divider {
      border: 0;
      border-top: 1px solid #cbd5e1;
      margin: 14px 0;
    }
    .title-block {
      text-align: center;
      margin-bottom: 14px;
    }
    .receipt-title {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 5px 0;
      letter-spacing: 0.5px;
    }
    .factura-no {
      font-size: 13px;
      color: #475569;
      margin: 0;
    }
    .section-title {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 10px 0;
    }
    .data-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 7px;
      font-size: 13px;
      line-height: 1.35;
    }
    .label {
      color: #334155;
      flex-shrink: 0;
    }
    .value {
      color: #0f172a;
      text-align: right;
    }
    .bold {
      font-weight: 700;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 12px 0;
    }
    .total-label {
      font-size: 20px;
      font-weight: 700;
      color: #0f172a;
    }
    .total-value {
      font-size: 22px;
      font-weight: 700;
      color: #0066ff;
    }
    .footer-note {
      text-align: center;
      font-size: 12px;
      margin-top: 22px;
      line-height: 1.5;
    }
    .note-tag {
      font-weight: 700;
    }
    .note-tag-pending {
      color: #854d0e;
    }
    .note-tag-paid {
      color: #166534;
    }
    .note-text {
      color: #475569;
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="header">
      <div class="brand">HIDROVIDA.</div>
      <div class="sub-brand">Sistema de Control de Agua Potable</div>
      <div class="sub-brand">El Salvador</div>
    </div>

    <hr class="divider" />

    <div class="title-block">
      <div class="receipt-title">RECIBO DE CONSUMO MENSUAL</div>
      <div class="factura-no">Factura No: ${facturaNo}</div>
    </div>

    <div class="data-row">
      <span class="label">Usuario:</span>
      <span class="value bold">${nombreUsuario}</span>
    </div>
    <div class="data-row">
      <span class="label">No. Cuenta / ID:</span>
      <span class="value bold">${cuentaDisplay}</span>
    </div>
    <div class="data-row">
      <span class="label">Periodo Facturado:</span>
      <span class="value bold">${periodo}</span>
    </div>
    <div class="data-row">
      <span class="label">Fecha de Emisión:</span>
      <span class="value bold">${fechaEmision}</span>
    </div>
    <div class="data-row">
      <span class="label">Estado:</span>
      <span class="value">${estadoNorm}</span>
    </div>

    <hr class="divider" />

    <div class="section-title">Lecturas Registradas</div>
    <div class="data-row">
      <span class="label">Lectura Anterior:</span>
      <span class="value bold">${lecturaAnt} m³</span>
    </div>
    <div class="data-row">
      <span class="label">Lectura Actual:</span>
      <span class="value bold">${lecturaAct} m³</span>
    </div>
    <div class="data-row">
      <span class="label">Consumo del Mes:</span>
      <span class="value bold">${consumo} m³</span>
    </div>

    <hr class="divider" />

    <div class="section-title">Detalle de Cobro</div>
    <div class="data-row">
      <span class="label">Cuota Fija Base:</span>
      <span class="value bold">$${cuotaBase}</span>
    </div>
    <div class="data-row">
      <span class="label">Consumo (${consumo} m³ x $${precioM3}):</span>
      <span class="value bold">$${costoConsumo}</span>
    </div>

    <hr class="divider" />

    <div class="total-row">
      <span class="total-label">Total a Pagar:</span>
      <span class="total-value">$${total}</span>
    </div>

    <hr class="divider" />

    <div class="footer-note">
      ${footerHtml}
    </div>
  </div>
</body>
</html>`;
};

/**
 * Dispara la ventana de impresión con la plantilla del recibo
 */
export const printReceipt = (inv = {}) => {
  const htmlContent = generateReceiptHtml(inv);

  // Abrir ventana emergente dedicada para la vista previa de impresión
  const printWindow = window.open('', '_blank', 'width=460,height=720,menubar=no,toolbar=no,location=no,status=no');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 350);
  } else {
    // Fallback con iframe invisible si los popups están deshabilitados
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(htmlContent);
    doc.close();
    iframe.contentWindow.focus();
    setTimeout(() => {
      iframe.contentWindow.print();
      setTimeout(() => {
        try {
          document.body.removeChild(iframe);
        } catch {}
      }, 2000);
    }, 350);
  }
};

