import { useContext, useEffect } from 'react';
import ActiveAlerts from '../components/ActiveAlerts';
import PhPanel from '../components/PhPanel';
import InfoCards from '../components/InfoCards';
import RegulatoryBadge from '../components/RegulatoryBadge';
import InvoicesPanel from '../components/InvoicesPanel';
import InvoiceHistory from '../components/InvoiceHistory';
import TipsCarousel from '../components/TipsCarousel';
import ReportsShortcut from '../components/ReportsShortcut';
import { alertas as fallbackAlertas } from './Alertas';
import { DataContext } from '../App';

const HomeUsuarioAU = () => {
  const { phData, tankLevel, lastUpdate, alertsData, refreshAlerts } = useContext(DataContext);

  useEffect(() => {
    if (refreshAlerts) refreshAlerts();
  }, [refreshAlerts]);

  const displayPh = phData !== null ? phData : 7.2;
  const displayTank = tankLevel !== null ? tankLevel : 78;
  const displayUpdate = lastUpdate || new Date();

  // Usar las alertas del contexto (que vienen del backend/API), con fallback a las estáticas
  const currentAlerts = alertsData || fallbackAlertas;

  return (
    <div className="home-page-au">
      <section className="dashboard-section">
        <ActiveAlerts alertas={currentAlerts} />
        <PhPanel phValue={displayPh} />
        <InfoCards phValue={displayPh} tankLevel={displayTank} lastUpdate={displayUpdate} />
        <ReportsShortcut />
        <InvoicesPanel />
        <InvoiceHistory />
        <TipsCarousel />
        <RegulatoryBadge />
      </section>
    </div>
  );
};

export default HomeUsuarioAU;
