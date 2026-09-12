import React, { useState } from 'react';
import './InvoiceHistory.css';
import clockIcon from '../assets/Reloj.svg';

const InvoiceHistory = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedState, setSelectedState] = useState('Todos los estados');

  const states = ['Pagado', 'Pendiente', 'Vencido'];

  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);
  
  const selectState = (state) => {
    setSelectedState(state);
    setIsDropdownOpen(false);
  };

  return (
    <div className="invoice-history-container">
      <div className="history-card">
        <div className="history-content-left">
          <div className="history-header">
            <img src={clockIcon} alt="Historial" className="history-icon" />
            <h3>Mi historial de recibos</h3>
          </div>
          
          <div className="history-table">
            <div className="history-columns">
              <div className="history-col">
                <span className="col-header">Periodo:</span>
                <span className="col-value">Jul-Ago</span>
              </div>
              <div className="history-col">
                <span className="col-header">Lectura Ant:</span>
                <span className="col-value">12m³</span>
              </div>
              <div className="history-col">
                <span className="col-header">Lectura Act:</span>
                <span className="col-value">15m³</span>
              </div>
              <div className="history-col">
                <span className="col-header">Consumo:</span>
                <span className="col-value">3m³</span>
              </div>
              <div className="history-col">
                <span className="col-header">Total:</span>
                <span className="col-value highlight-price">$6.50</span>
              </div>
            </div>
            
            <div className="history-status-row">
              <span className="col-header">Estado:</span>
              <span className="invoice-badge badge-pending">Pendiente</span>
            </div>
          </div>
        </div>

        <div className="history-filters-right">
          <div className="search-box">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" placeholder="Buscar periodo" />
          </div>

          <div className="custom-dropdown-container">
            <button className="dropdown-toggle" onClick={toggleDropdown}>
              <span className="dropdown-text">{selectedState}</span>
              <div className="dropdown-icon-wrapper">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1f2937" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={isDropdownOpen ? 'rotated' : ''}>
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </div>
            </button>
            
            {isDropdownOpen && (
              <div className="dropdown-menu">
                {states.map((state) => (
                  <div key={state} className="dropdown-item" onClick={() => selectState(state)}>
                    {state}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceHistory;
