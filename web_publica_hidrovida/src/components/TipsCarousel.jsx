import React, { useState } from 'react';
import './TipsCarousel.css';

import tip1 from '../assets/tips/tip1.png';
import tip2 from '../assets/tips/tip2.png';
import tip3 from '../assets/tips/tip3.png';

const tipsData = [
  { id: 1, image: tip1, alt: 'Toma duchas cortas' },
  { id: 2, image: tip3, alt: 'Repara fugas' },
  { id: 3, image: tip2, alt: 'Usa la lavadora con carga completa' }
];

const TipsCarousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === tipsData.length - 1 ? 0 : prevIndex + 1
    );
  };

  const handlePrev = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? tipsData.length - 1 : prevIndex - 1
    );
  };

  return (
    <div className="tips-carousel-container">
      <h3 className="tips-carousel-title">Consejos para el cuidado del agua</h3>
      
      <div className="tips-carousel-wrapper">
        <button className="carousel-control prev" onClick={handlePrev}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="carousel-viewport">
          <div 
            className="carousel-track" 
            style={{ transform: `translateX(-${currentIndex * 33.333}%)` }}
          >
            {tipsData.map((tip) => (
              <div className="carousel-item" key={tip.id} style={{ flex: '0 0 33.333%', padding: '0 10px', boxSizing: 'border-box', display: 'flex', justifyContent: 'center' }}>
                <img src={tip.image} alt={tip.alt} style={{ width: '100%', borderRadius: '12px', objectFit: 'contain' }} />
              </div>
            ))}
          </div>
        </div>

        <button className="carousel-control next" onClick={handleNext}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default TipsCarousel;
