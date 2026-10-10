import React, { useState, useContext } from 'react';
import AlertPublishForm from '../../components/admin/AlertPublishForm';
import AdminAlertsList from '../../components/admin/AdminAlertsList';
import '../../components/admin/AdminAlerts.css';
import { DataContext } from '../../App';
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
    // Simulando el guardado asíncrono hacia el backend
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Convertir la fecha al formato que usa la lista de visualización
    const fechaFormat = `${formData.fecha} | ${formData.hora}:${formData.minuto} ${formData.ampm}`;
    
    const newAlert = {
      id: Date.now(),
      tipo: formData.tipoAlerta.toLowerCase(),
      severity: formData.tipoAlerta,
      titulo: formData.titulo,
      zona: formData.zonaAfectada,
      fecha: fechaFormat,
      motivo: formData.motivo,
      descripcion: formData.descripcion
    };
    
    // Insertamos la nueva alerta al principio de la lista global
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
