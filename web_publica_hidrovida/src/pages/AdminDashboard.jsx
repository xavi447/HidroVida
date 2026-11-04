import React, { useContext, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import WelcomeBanner from '../components/admin/WelcomeBanner';
import AdminControlConsole from '../components/admin/AdminControlConsole';
import {
  EstadoAguaCard,
  EstacionesActivasCard,
  AlertasActivasCard
} from '../components/admin/Card';
import QualityChartPanel from '../components/admin/QualityChartPanel';
import RecentAlertsWidget from '../components/admin/RecentAlertsWidget';
import SystemActivityLog from '../components/admin/SystemActivityLog';
import { DataContext } from '../App';

const AdminDashboard = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab') || 'alertas';
  const { alertsData, refreshAlerts } = useContext(DataContext) || {};

  useEffect(() => {
    if (refreshAlerts) {
      refreshAlerts();
    }
  }, [refreshAlerts]);

  useEffect(() => {
    if (location.search.includes('tab=')) {
      const el = document.getElementById('admin-control-console');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.search]);

  return (
    <div className="admin-dashboard-page" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '60px' }}>
      <WelcomeBanner />

      <div className="admin-content-container">
        <div className="admin-cards-grid">
          <EstadoAguaCard />
          <EstacionesActivasCard />
          <AlertasActivasCard alerts={alertsData} />
        </div>

        <div className="admin-middle-section">
          <QualityChartPanel />
          <RecentAlertsWidget alerts={alertsData} />
        </div>

        <SystemActivityLog />
      </div>

      <div style={{ width: '100%', maxWidth: '1040px', padding: '0 20px', boxSizing: 'border-box', marginTop: '30px' }}>
        <AdminControlConsole key={currentTab} initialTab={currentTab} />
      </div>
    </div>
  );
};

export default AdminDashboard;

