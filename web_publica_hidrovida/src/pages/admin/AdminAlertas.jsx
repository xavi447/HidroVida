import React, { useState, useContext } from 'react';
import AlertPublishForm from '../../components/admin/AlertPublishForm';
import AdminAlertsList from '../../components/admin/AdminAlertsList';
import '../../components/admin/AdminAlerts.css';
import { DataContext } from '../../App';
import { getAlertIcon } from '../Alertas';
import iconExito from '../../assets/success.svg';
import iconEliminar from '../../assets/ix_error.svg';

const AdminAlertas = () => {
  const { alertsData, setAlertsData, refreshAlerts } = useContext(DataContext);
  const [toastMessage, setToastMessage] = useState(null);

  React.useEffect(() => {
    if (refreshAlerts) refreshAlerts();
  }, [refreshAlerts]);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handlePublish = async (formData) => {
    let hourNum = Number.parseInt(formData.hora, 10);
    if (formData.ampm === 'PM' && hourNum < 12) hourNum += 12;
    if (formData.ampm === 'AM' && hourNum === 12) hourNum = 0;
    const horaHHmm = `${String(hourNum).padStart(2, '0')}:${formData.minuto || '00'}`;
    
    let fechaISO = '';
    if (formData.fecha) {
      const parts = String(formData.fecha).trim().split(/[-/]/);
      if (parts.length === 3 && parts[0].length === 4) {
        fechaISO = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      } else {
        const d = new Date(formData.fecha);
        fechaISO = !Number.isNaN(d.getTime()) ? d.toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
      }
    } else {
      fechaISO = new Date().toISOString().split('T')[0];
    }

    const tipoMap = {
      'ROJO': 'red',
      'AMARILLO': 'yellow',
      'AZUL': 'blue',
      'VERDE': 'green'
    };
    const tipoCode = tipoMap[formData.tipoAlerta] || formData.tipoAlerta?.toLowerCase() || 'blue';

    const payload = {
      tipo_alerta: tipoCode,
      zona_afectada: formData.zonaAfectada,
      titulo: formData.titulo,
      fecha_evento: fechaISO,
      hora_inicio: horaHHmm,
      motivo: formData.motivo,
      descripcion: formData.descripcion,
      visible_publico: true
    };

    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const resp = await fetch('/api/alerts', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      const errorMsg = Array.isArray(errData.details) 
        ? errData.details.join(' ') 
        : (errData.error || 'Error al guardar la alerta en la base de datos.');
      showToast(errorMsg, 'error');
      throw new Error(errorMsg);
    }

    const resData = await resp.json();
    const publishedAlert = resData.alert;

    const fechaFormat = `${formData.fecha} | ${formData.hora}:${formData.minuto} ${formData.ampm}`;
    const newAlert = {
      ...publishedAlert,
      id: publishedAlert.id || publishedAlert.id_alerta,
      id_alerta: publishedAlert.id || publishedAlert.id_alerta,
      tipo: publishedAlert.tipo || tipoCode,
      severity: formData.tipoAlerta,
      titulo: formData.titulo,
      zona: formData.zonaAfectada,
      zona_afectada: formData.zonaAfectada,
      fecha: fechaFormat,
      motivo: formData.motivo,
      descripcion: formData.descripcion,
      estado: 'activa',
      icono: getAlertIcon(publishedAlert)
    };

    setAlertsData((prev) => [newAlert, ...(prev || []).filter(a => (a.id || a.id_alerta) !== newAlert.id)]);
    if (refreshAlerts) {
      setTimeout(() => refreshAlerts(), 600);
    }
    showToast('Alerta publicada con éxito');
  };

  const handleAlertDeleted = () => {
    if (refreshAlerts) refreshAlerts();
    showToast('Alerta eliminada correctamente', 'error');
  };

  return (
    <div className="admin-alertas-page">
      <div className="admin-alertas-content">
        <div className="admin-alertas-col left-col">
          <AlertPublishForm onPublish={handlePublish} />
        </div>
        <div className="admin-alertas-col right-col">
          <AdminAlertsList onAlertDeleted={handleAlertDeleted} />
        </div>
      </div>

      {toastMessage && (
        <div className={`admin-toast ${toastMessage.type}`}>
          <span className="toast-icon">
            <img src={toastMessage.type === 'success' ? iconExito : iconEliminar} alt="Status" style={{ width: '20px', height: '20px' }} />
          </span>
          {toastMessage.message}
        </div>
      )}
    </div>
  );
};

export default AdminAlertas;
