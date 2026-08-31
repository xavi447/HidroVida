import ActiveAlerts from '../components/ActiveAlerts';
import PhPanel from '../components/PhPanel';
import { alertas } from './Alertas';

const HomeUsuarioAU = () => {
  return (
    <div className="home-page-au">
      <ActiveAlerts alertas={alertas} />
      <section className="hero-section" style={{ minHeight: '400px' }}>
        <PhPanel phValue={7.2} />
      </section>
    </div>
  );
};

export default HomeUsuarioAU;
