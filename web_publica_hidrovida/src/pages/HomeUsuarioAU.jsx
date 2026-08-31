import React from 'react';
import heroImage from '../assets/image 5.png';
import ActiveAlerts from '../components/ActiveAlerts';
import { alertas } from './Alertas';

const HomeUsuarioAU = () => {
  return (
    <div className="home-page-au">
      <ActiveAlerts alertas={alertas} />
      <section className="hero-section" style={{ minHeight: '400px' }}>
        { }
      </section>
    </div>
  );
};

export default HomeUsuarioAU;
