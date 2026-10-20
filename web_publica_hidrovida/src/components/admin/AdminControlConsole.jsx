import React, { useState } from 'react';
import './AdminControlConsole.css';
import AdminAlertas from '../../pages/admin/AdminAlertas';
import AdminIncidents from './AdminIncidents';
import FacturacionPanel from './FacturacionPanel';

import iconAlertas from '../../assets/icon-notificacion.svg';
import iconUsuarios from '../../assets/icon-perfil.svg';
import iconReportes from '../../assets/icon-reporte.svg';
import iconFacturacion from '../../assets/Icon-recibo.svg';
import iconConsola from '../../assets/ion_speedometer.svg';

const INITIAL_USERS = [
  { id: 1, nombre: 'Walter Benavides', cuenta: '0000-000001-000-0', rol: 'Administrador', estado: 'Activo', zona: 'Sector Norte' },
  { id: 2, nombre: 'Javier Soriano', cuenta: '0000-000002-000-0', rol: 'Administrador', estado: 'Activo', zona: 'Sector Centro' },
  { id: 3, nombre: 'Steven Campos', cuenta: '0000-000003-000-0', rol: 'Administrador', estado: 'Activo', zona: 'Sector Este' },
  { id: 4, nombre: 'Ana Torres', cuenta: '1234-567890-123-4', rol: 'Usuario', estado: 'Activo', zona: 'Sector Este' },
  { id: 5, nombre: 'María Gómez', cuenta: '9876-543210-987-6', rol: 'Usuario', estado: 'Activo', zona: 'Sector Norte' },
  { id: 6, nombre: 'Carlos Ruiz', cuenta: '1111-222233-444-5', rol: 'Usuario', estado: 'Activo', zona: 'Sector Sur' },
];

const AdminControlConsole = ({ initialTab = 'alertas' }) => {
  const [activeTab, setActiveTab] = useState(initialTab);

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
            onClick={() => setActiveTab('alertas')}
          >
            <img src={iconAlertas} alt="Alertas" className="tab-icon-svg" /> 
            <span>Gestión de Alertas</span>
          </button>
          <button 
            type="button"
            className={`console-tab ${activeTab === 'usuarios' ? 'active' : ''}`}
            onClick={() => setActiveTab('usuarios')}
          >
            <img src={iconUsuarios} alt="Usuarios" className="tab-icon-svg" /> 
            <span>Gestión de Usuarios</span>
          </button>
          <button 
            type="button"
            className={`console-tab ${activeTab === 'reportes' ? 'active' : ''}`}
            onClick={() => setActiveTab('reportes')}
          >
            <img src={iconReportes} alt="Reportes" className="tab-icon-svg" /> 
            <span>Reportes Comunidad</span>
          </button>
          <button 
            type="button"
            className={`console-tab ${activeTab === 'facturacion' ? 'active' : ''}`}
            onClick={() => setActiveTab('facturacion')}
          >
            <img src={iconFacturacion} alt="Facturación" className="tab-icon-svg" /> 
            <span>Facturación y Recibos</span>
          </button>
        </div>
      </div>

      <div className="admin-console-content">
        {activeTab === 'alertas' && <AdminAlertas />}
        
        {activeTab === 'usuarios' && (
          <div className="gestion-usuarios-layout">
            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Nombre Completo</th>
                    <th>Número de Cuenta</th>
                    <th>Zona Asignada</th>
                    <th>Rol</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {INITIAL_USERS.map((user) => (
                    <tr key={user.id}>
                      <td className="user-name-cell">{user.nombre}</td>
                      <td className="user-account-cell">{user.cuenta}</td>
                      <td>{user.zona}</td>
                      <td>
                        <span className={`user-role-badge ${user.rol === 'Administrador' ? 'badge-admin' : 'badge-user'}`}>
                          {user.rol}
                        </span>
                      </td>
                      <td>
                        <span className="user-status-pill">
                          <span className="status-dot"></span>
                          {user.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'reportes' && <AdminIncidents />}

        {activeTab === 'facturacion' && <FacturacionPanel />}
      </div>
    </div>
  );
};

export default AdminControlConsole;
