import React from 'react';
import WelcomeBanner from '../components/admin/WelcomeBanner';
import { 
  EstadoAguaCard, 
  EstacionesActivasCard, 
  AlertasActivasCard 
} from '../components/admin/Card';
import QualityChartPanel from '../components/admin/QualityChartPanel';
import RecentAlertsWidget from '../components/admin/RecentAlertsWidget';
import SystemActivityLog from '../components/admin/SystemActivityLog';
import AdminControlConsole from '../components/admin/AdminControlConsole';
import { alertas } from './Alertas';

const AdminDashboard = () => {
  return (
    <div className="admin-dashboard-page" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '60px' }}>
      <WelcomeBanner />
      <div className="admin-content-container">
        <div className="admin-cards-grid">
          <EstadoAguaCard />
          <EstacionesActivasCard />
          <AlertasActivasCard alerts={alertas} />
        </div>

        <div className="admin-middle-section">
          <QualityChartPanel />
          <RecentAlertsWidget alerts={alertas} />
        </div>

        <SystemActivityLog />
        <AdminControlConsole />
      </div>
    </div>
  );
};

export default AdminDashboard;

