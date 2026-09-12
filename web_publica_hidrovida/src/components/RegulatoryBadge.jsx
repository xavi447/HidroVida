import React from 'react';
import { Link } from 'react-router-dom';
import './RegulatoryBadge.css';

const RegulatoryBadge = () => {
  return (
    <div className="regulatory-badge-container">
      <div className="regulatory-badge-card">
        <div className="regulatory-badge-left">
          <svg className="regulatory-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#14b8a6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span className="regulatory-text">
            Cumplimos con las normativas de calidad establecidas por las Autoridades
          </span>
        </div>
        <Link to="/normativas" className="regulatory-link">
          Ver normativas de la<br />OMS y del MINSAL &rarr;
        </Link>
      </div>
    </div>
  );
};

export default RegulatoryBadge;
