import React, { useState, useEffect, useMemo } from 'react';
import { sortIncidents } from '../../utils/incidentPriority';
import IncidentsList from './IncidentsList';
import IncidentDetailModal from './IncidentDetailModal';
import IncidentResolveModal from './IncidentResolveModal';
import iconReporte from '../../assets/icon-reporte.svg';
import iconLupa from '../../assets/Lupa de busqueda.svg';
import './AdminIncidents.css';


const AdminIncidents = () => {
  const [incidents, setIncidents] = useState([]);
  const [filterText, setFilterText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [resolvingIncident, setResolvingIncident] = useState(null);

  const fetchIncidents = async () => {
    setIsLoading(true);
    setError(false);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/incidents?solo_pendientes=true', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.incidents || []);
        const mapped = list.map((inc) => ({
          id: inc.id_incidencia || inc.id,
          id_incidencia: inc.id_incidencia || inc.id,
          categoria: inc.tipo || 'Incidencia de agua',
          descripcion: inc.descripcion || '',
          zona: inc.zona_afectada || 'Zona General',
          usuario: {
            nombre: inc.usuario_nombre || 'Usuario Comunitario',
            telefono: inc.usuario_telefono || inc.telefono || inc.usuario?.telefono || '0000-0000'
          },
          fecha: inc.fecha_hora_reporte || new Date().toISOString(),
          prioridad: (inc.prioridad || 'MEDIA').toUpperCase(),
          estado: inc.estado || 'Nueva'
        }));
        setIncidents(mapped);
      } else {
        setError(true);
      }
    } catch (err) {
      console.warn('Error al cargar incidencias:', err.message);
      setError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchIncidents();
  }, []);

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

  const handleConfirmResolve = async (id, resolutionData) => {
    const token = localStorage.getItem('token');
    try {
      if (token && id) {
        await fetch(`/api/incidents/${id}/resolve`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            solucion: resolutionData?.solucion || 'Incidencia atendida y resuelta por la administración de HidroVida.',
            fecha_resolucion: resolutionData?.fecha_resolucion
          })
        });
      }
    } catch (err) {
      console.warn('Error resolviendo incidencia:', err.message);
    }
    setIncidents(prev => prev.filter(inc => inc.id !== id && inc.id_incidencia !== id));
    setResolvingIncident(null);
    if (selectedIncident && (selectedIncident.id === id || selectedIncident.id_incidencia === id)) {
      setSelectedIncident(null);
    }
  };

  const handleResolve = async (id) => {
    const token = localStorage.getItem('token');
    try {
      if (token && id && id !== 9999) {
        await fetch(`/api/incidents/${id}/resolve`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ solucion: 'Incidencia atendida y resuelta por la administración de HidroVida.' })
        });
      }
    } catch (err) {
      console.warn('Error resolviendo incidencia:', err.message);
    }
    setIncidents(prev => prev.filter(inc => inc.id !== id && inc.id_incidencia !== id));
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
        onOpenResolve={(inc) => { setSelectedIncident(null); setResolvingIncident(inc); }}
        onResolve={handleResolve}
        isLoading={isLoading}
        error={error}
        onRetry={fetchIncidents}
        onCardClick={setSelectedIncident}
      />
      
      {selectedIncident && !resolvingIncident && (
        <IncidentDetailModal 
          incident={selectedIncident} 
          onClose={() => setSelectedIncident(null)}
          onOpenResolve={setResolvingIncident}
        onResolve={handleResolve}
        />
      )}

      {resolvingIncident && (
        <IncidentResolveModal
          incident={resolvingIncident}
          onClose={() => setResolvingIncident(null)}
          onConfirmResolve={handleConfirmResolve}
        />
      )}
    </div>
  );
};

export default AdminIncidents;
