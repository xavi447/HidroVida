import React, { useState, useContext } from 'react';
import AlertPublishForm from '../../components/admin/AlertPublishForm';
import AdminAlertsList from '../../components/admin/AdminAlertsList';
import '../../components/admin/AdminAlerts.css';
import { DataContext } from '../../App';
import { getAlertIcon } from '../Alertas';
import iconExito from '../../assets/success.svg';
import iconEliminar from '../../assets/ix_error.svg';

const AdminAlertas = () => {
  const { alertsData, setAlertsData } = useContext(DataContext);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handlePublish = async (formData) => {
    let hourNum = parseInt(formData.hora, 10);
    if (formData.ampm === 'PM' && hourNum < 12) hourNum += 12;
    if (formData.ampm === 'AM' && hourNum === 12) hourNum = 0;
    const horaHHmm = `${String(hourNum).padStart(2, '0')}:${formData.minuto}`;
    const fechaISO = formData.fecha || new Date().toISOString().split('T')[0];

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
    let publishedAlert = null;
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
        }
      }
    } catch (err) {
      console.warn('API /api/alerts:', err.message);
    }

    const fechaFormat = `${formData.fecha} | ${formData.hora}:${formData.minuto} ${formData.ampm}`;
    const rawAlertObj = publishedAlert || {
      id: Date.now(),
      id_alerta: Date.now(),
      tipo: tipoCode,
      severity: formData.tipoAlerta,
      titulo: formData.titulo,
      zona: formData.zonaAfectada,
      zona_afectada: formData.zonaAfectada,
      fecha: fechaFormat,
      motivo: formData.motivo,
      descripcion: formData.descripcion
    };
    const newAlert = {
      ...rawAlertObj,
      icono: rawAlertObj.icono || getAlertIcon(rawAlertObj)
    };

    setAlertsData([newAlert, ...(alertsData || [])]);
    showToast('Alerta publicada con éxito');
  };

  const handleAlertDeleted = () => {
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
