import React, { useState } from 'react';
import './InvoiceHistory.css';
import clockIcon from '../assets/Reloj.svg';

const mockHistoryData = [
  { id: 1, periodo: 'Jul-Ago', lecturaAnt: '12m³', lecturaAct: '15m³', consumo: '3m³', total: '$6.50', estado: 'Pendiente' },
  { id: 2, periodo: 'May-Jun', lecturaAnt: '9m³', lecturaAct: '12m³', consumo: '3m³', total: '$6.00', estado: 'Pagado' },
  { id: 3, periodo: 'Mar-Abr', lecturaAnt: '5m³', lecturaAct: '9m³', consumo: '4m³', total: '$8.00', estado: 'Pagado' },
  { id: 4, periodo: 'Ene-Feb', lecturaAnt: '2m³', lecturaAct: '5m³', consumo: '3m³', total: '$6.00', estado: 'Pagado' }
];

const InvoiceHistory = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedState, setSelectedState] = useState('Todos los estados');
  const [searchTerm, setSearchTerm] = useState('');

  const states = ['Todos los estados', 'Pagado', 'Pendiente', 'Vencido'];

  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);
  
  const selectState = (state) => {
    setSelectedState(state);
    setIsDropdownOpen(false);
  };

  const filteredHistory = mockHistoryData.filter((item) => {
    const matchesState = selectedState === 'Todos los estados' || item.estado.toLowerCase() === selectedState.toLowerCase();
    const matchesSearch = item.periodo.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesState && matchesSearch;
  });

  return (
    <div className="invoice-history-container">
      <div className="history-card" style={{ flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '15px' }}>
          <div className="history-header">
            <img src={clockIcon} alt="Historial" className="history-icon" />
            <h3>Mi historial de recibos</h3>
          </div>

          <div className="history-filters-right">
            <div className="search-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input 
                type="text" 
                placeholder="Buscar período" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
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

        {filteredHistory.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
            No se encontraron recibos que coincidan con los filtros.
          </div>
        ) : (
          filteredHistory.map((item) => (
            <div key={item.id} className="history-content-left" style={{ width: '100%', borderTop: '1px solid #e2e8f0', paddingTop: '15px' }}>
              <div className="history-table">
                <div className="history-columns">
                  <div className="history-col">
                    <span className="col-header">Período:</span>
                    <span className="col-value">{item.periodo}</span>
                  </div>
                  <div className="history-col">
                    <span className="col-header">Lectura Ant:</span>
                    <span className="col-value">{item.lecturaAnt}</span>
                  </div>
                  <div className="history-col">
                    <span className="col-header">Lectura Act:</span>
                    <span className="col-value">{item.lecturaAct}</span>
                  </div>
                  <div className="history-col">
                    <span className="col-header">Consumo:</span>
                    <span className="col-value">{item.consumo}</span>
                  </div>
                  <div className="history-col">
                    <span className="col-header">Total:</span>
                    <span className="col-value highlight-price">{item.total}</span>
                  </div>
                </div>
                
                <div className="history-status-row">
                  <span className="col-header">Estado:</span>
                  <span className={`invoice-badge ${item.estado === 'Pagado' ? 'badge-paid' : item.estado === 'Vencido' ? 'badge-vencido' : 'badge-pending'}`}>
                    {item.estado}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default InvoiceHistory;
