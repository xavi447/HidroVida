import React from 'react';
import heroImage from '../assets/image 5.png'; // Using the same image as public home for now

const HomeUsuarioAU = () => {
  return (
    <div className="home-page-au">
      <section className="hero-section">
        <div className="hero-text-column">
          <h1>¡Bienvenido a tu panel de control, Usuario!</h1>
          <p>
            Placeholdeeer
          </p>
          <button className="cta-button">
            Placeholder
            <svg className="cta-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>

        <div className="hero-image-column">
          <img src={heroImage} alt="Dashboard usuario" className="hero-image" />
        </div>
      </section>
    </div>
  );
};

export default HomeUsuarioAU;
