import { useContext } from 'react';
import ActiveAlerts from '../components/ActiveAlerts';
import PhPanel from '../components/PhPanel';
import InfoCards from '../components/InfoCards';
import RegulatoryBadge from '../components/RegulatoryBadge';
import InvoicesPanel from '../components/InvoicesPanel';
import InvoiceHistory from '../components/InvoiceHistory';
import TipsCarousel from '../components/TipsCarousel';
import ReportsShortcut from '../components/ReportsShortcut';
import { alertas } from './Alertas';
import { DataContext } from '../App';

const HomeUsuarioAU = () => {
  const { phData, tankLevel, lastUpdate } = useContext(DataContext);

  const displayPh = phData !== null ? phData : 7.2;
  const displayTank = tankLevel !== null ? tankLevel : 78;
  const displayUpdate = lastUpdate || new Date();

  return (
    <div className="home-page-au">
      <ActiveAlerts alertas={alertas} />
      <section className="dashboard-section" style={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'center' }}>
        <PhPanel phValue={displayPh} />
        <InfoCards phValue={displayPh} tankLevel={displayTank} lastUpdate={displayUpdate} />
        <InvoicesPanel />
        <InvoiceHistory />
        <ReportsShortcut />
        <TipsCarousel />
        <RegulatoryBadge />
      </section>
    </div>
  );
};

export default HomeUsuarioAU;
