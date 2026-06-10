import React from 'react';
import tankDesignImg from '../assets/tank_design.jpeg';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();

  return (
    <section className="hero-section" id="hero">
      {/* Columna de texto */}
      <div className="hero-text-column">
        <h1>Tu tranquilidad,<br />nuestra prioridad</h1>
        <p>
          HidroVida te permite monitorear la calidad del agua en tiempo real.
          Recibe alertas instantáneas de cortes y reporta incidencias fácilmente
          para asegurar el bienestar de tu familia.
        </p>
        <button
          className="cta-button"
          id="cta-consultar"
          onClick={() => navigate('/Monitoreo')}
        >
          Consultar calidad del agua
          <span className="cta-arrow">→</span>
        </button>
      </div>

      {/* Columna de imagen */}
      <div className="hero-image-column">
        <img
          src={tankDesignImg}
          alt="Ilustración de torre de agua elevada en un entorno natural con colinas verdes y río"
          className="hero-image"
        />
      </div>
    </section>
  );
};

export default Home;
