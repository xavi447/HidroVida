import ActiveAlerts from '../components/ActiveAlerts';
import PhPanel from '../components/PhPanel';
import InfoCards from '../components/InfoCards';
import { alertas } from './Alertas';

const HomeUsuarioAU = () => {
  return (
    <div className="home-page-au">
      <ActiveAlerts alertas={alertas} />
      <section className="dashboard-section" style={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'center' }}>
        <PhPanel phValue={7.2} />
        <InfoCards phValue={7.2} tankLevel={78} lastUpdate={new Date()} />
      </section>
    </div>
  );
};

export default HomeUsuarioAU;
