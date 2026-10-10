import React, { useState } from 'react';
import './AdminControlConsole.css';
import AdminAlertas from '../../pages/admin/AdminAlertas';
import AdminIncidents from './AdminIncidents';

// Importando iconos reales
import iconAlertas from '../../assets/icon-notificacion.svg';
import iconUsuarios from '../../assets/icon-perfil.svg';
import iconReportes from '../../assets/icon-reporte.svg';
import iconFacturacion from '../../assets/Icon-recibo.svg';
import iconConsola from '../../assets/ion_speedometer.svg';

const AdminControlConsole = () => {
  const [activeTab, setActiveTab] = useState('alertas');

  return (
    <div className="admin-control-console">
      <div className="admin-console-header">
        <img src={iconConsola} alt="Consola" className="shield-icon" style={{ width: '20px', height: '20px', filter: 'brightness(0) invert(1)' }} /> Consola de Control de Administración
      </div>
      
      <div className="admin-console-tabs-wrapper">
        <div className="admin-console-tabs">
          <button 
            className={`console-tab ${activeTab === 'alertas' ? 'active' : ''}`}
            onClick={() => setActiveTab('alertas')}
          >
            <img src={iconAlertas} alt="Alertas" className="tab-icon-svg" /> Gestión de Alertas
          </button>
          <button 
            className={`console-tab ${activeTab === 'usuarios' ? 'active' : ''}`}
            onClick={() => setActiveTab('usuarios')}
          >
            <img src={iconUsuarios} alt="Usuarios" className="tab-icon-svg" /> Gestión de Usuarios
          </button>
          <button 
            className={`console-tab ${activeTab === 'reportes' ? 'active' : ''}`}
            onClick={() => setActiveTab('reportes')}
          >
            <img src={iconReportes} alt="Reportes" className="tab-icon-svg" /> Reportes Comunidad
          </button>
          <button 
            className={`console-tab ${activeTab === 'facturacion' ? 'active' : ''}`}
            onClick={() => setActiveTab('facturacion')}
          >
            <img src={iconFacturacion} alt="Facturación" className="tab-icon-svg" /> Facturación y Recibos
          </button>
        </div>
      </div>

      <div className="admin-console-content">
        {activeTab === 'alertas' && <AdminAlertas />}
        {activeTab === 'reportes' && <AdminIncidents />}
        {activeTab !== 'alertas' && activeTab !== 'reportes' && (
          <div className="console-placeholder">
            <p>Módulo de <strong>{activeTab}</strong> en desarrollo...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminControlConsole;
