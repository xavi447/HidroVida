import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import './AdminControlConsole.css';
import AdminAlertas from '../../pages/admin/AdminAlertas';
import AdminIncidents from './AdminIncidents';
import FacturacionPanel from './FacturacionPanel';
import AdminUsersPanel from './AdminUsersPanel';

import iconAlertas from '../../assets/icon-notificacion.svg';
import iconUsuarios from '../../assets/icon-perfil.svg';
import iconReportes from '../../assets/icon-reporte.svg';
import iconFacturacion from '../../assets/Icon-recibo.svg';
import iconConsola from '../../assets/ion_speedometer.svg';

const AdminControlConsole = ({ initialTab = 'alertas' }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') || initialTab;
  const [activeTab, setActiveTab] = useState(tabFromUrl);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Sincronizar tab con URL cuando cambia externamente
  useEffect(() => {
    const tabParam = searchParams.get('tab') || initialTab;
    setActiveTab(tabParam);
  }, [searchParams]);

  return (
    <div className="admin-control-console" id="admin-control-console">
      <div className="admin-console-header">
        <img 
          src={iconConsola} 
          alt="Consola" 
          className="shield-icon" 
          style={{ width: '20px', height: '20px', filter: 'brightness(0) invert(1)' }} 
        /> 
        <span>Consola de Control de Administración</span>
      </div>
      
      <div className="admin-console-tabs-wrapper">
        <div className="admin-console-tabs" role="tablist">
          <button 
            type="button"
            className={`console-tab ${activeTab === 'alertas' ? 'active' : ''}`}
            onClick={() => handleTabChange('alertas')}
          >
            <img src={iconAlertas} alt="Alertas" className="tab-icon-svg" /> 
            <span>Gestión de Alertas</span>
          </button>
          <button 
            type="button"
            className={`console-tab ${activeTab === 'usuarios' ? 'active' : ''}`}
            onClick={() => handleTabChange('usuarios')}
          >
            <img src={iconUsuarios} alt="Usuarios" className="tab-icon-svg" /> 
            <span>Gestión de Usuarios</span>
          </button>
          <button 
            type="button"
            className={`console-tab ${activeTab === 'reportes' ? 'active' : ''}`}
            onClick={() => handleTabChange('reportes')}
          >
            <img src={iconReportes} alt="Reportes" className="tab-icon-svg" /> 
            <span>Reportes Comunidad</span>
          </button>
          <button 
            type="button"
            className={`console-tab ${activeTab === 'facturacion' ? 'active' : ''}`}
            onClick={() => handleTabChange('facturacion')}
          >
            <img src={iconFacturacion} alt="Facturación" className="tab-icon-svg" /> 
            <span>Facturación y Recibos</span>
          </button>
        </div>
      </div>

      <div className="admin-console-content">
        {activeTab === 'alertas' && <AdminAlertas />}
        
        {activeTab === 'usuarios' && <AdminUsersPanel />}

        {activeTab === 'reportes' && <AdminIncidents />}

        {activeTab === 'facturacion' && <FacturacionPanel />}
      </div>
    </div>
  );
};

export default AdminControlConsole;
