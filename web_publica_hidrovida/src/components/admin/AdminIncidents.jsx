import React, { useState, useEffect, useMemo } from 'react';
import { sortIncidents, mockIncidents } from '../../utils/incidentPriority';
import IncidentsList from './IncidentsList';
import IncidentDetailModal from './IncidentDetailModal';
import iconReporte from '../../assets/icon-reporte.svg';
import iconLupa from '../../assets/Lupa de busqueda.svg';
import './AdminIncidents.css';

const AdminIncidents = () => {
  const [incidents, setIncidents] = useState([]);
  const [filterText, setFilterText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const fetchIncidents = () => {
    setIsLoading(true);
    setError(false);
    // Simulando una llamada a API
    setTimeout(() => {
      // Simular éxito (puedes cambiar esto para ver el error)
      setIncidents(mockIncidents);
      setIsLoading(false);
    }, 800);
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  // Ordenar y filtrar incidencias (lógica de T-001)
  const sortedIncidents = useMemo(() => {
    let filtered = incidents;
    if (filterText) {
      const lower = filterText.toLowerCase();
      filtered = incidents.filter(inc => 
        inc.categoria.toLowerCase().includes(lower) ||
        inc.zona.toLowerCase().includes(lower) ||
        inc.descripcion.toLowerCase().includes(lower)
      );
    }
    return sortIncidents(filtered);
  }, [incidents, filterText]);

  const handleResolve = (id) => {
    setIncidents(prev => prev.filter(inc => inc.id !== id));
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'p. m.' : 'a. m.';
    hours = hours % 12;
    hours = hours ? hours : 12; 
    const strHours = String(hours).padStart(2, '0');
    
    return `${day}/${month}/${year} ${strHours}:${minutes} ${ampm}`;
  };

  // Asignamos colores según prioridad para cumplir CA-02 (visualmente más destacadas)
  // Aunque en el mockup todas salen azules, aplicamos diferenciador jerárquico.
  const getPriorityClass = (prioridad) => {
    if (prioridad === 'ALTA') return 'inc-badge-red';
    if (prioridad === 'MEDIA') return 'inc-badge-yellow';
    return 'inc-badge-blue';
  };

  return (
    <div className="admin-incidents-page">
      <div className="admin-inc-header-row">
        <h3 className="admin-inc-title">
          <img src={iconReporte} alt="Reportes" className="inc-title-icon" /> Reportes de Falla Recibidos
        </h3>
        <div className="admin-inc-search">
          <img src={iconLupa} alt="Buscar" className="inc-search-icon" />
          <input 
            type="text" 
            placeholder="Filtrar reportes..." 
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
        </div>
      </div>

      <IncidentsList 
        incidents={sortedIncidents}
        onResolve={handleResolve}
        isLoading={isLoading}
        error={error}
        onRetry={fetchIncidents}
        onCardClick={setSelectedIncident}
      />
      
      {selectedIncident && (
        <IncidentDetailModal 
          incident={selectedIncident} 
          onClose={() => setSelectedIncident(null)}
          onResolve={handleResolve}
        />
      )}
    </div>
  );
};

export default AdminIncidents;
