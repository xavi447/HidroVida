import React, { useState } from 'react';
import ActivityItem from './ActivityItem';
import './SystemActivityLog.css';

// Datos iniciales estructurados con props específicas para cada tipo de evento (T-008)
const INITIAL_ACTIVITIES = [
  {
    id: 1,
    type: 'alert',
    title: 'Reporte de falla recibido',
    description: 'Tubería rota',
    location: 'colonia 2- casa 15',
    date: '02/03/26',
    timeOfDay: '7:25',
    time: 'Hace 3 meses'
  },
  {
    id: 2,
    type: 'sensor',
    title: 'Lectura de sensores simulada',
    ph: 4.50,
    tankLevel: 75,
    date: '03/05/2026',
    timeOfDay: '11:45',
    time: 'Hace 3 horas'
  },
  {
    id: 3,
    type: 'alert',
    title: 'Reporte de falla recibido',
    description: 'Tubería rota',
    location: 'toda la comunidad',
    date: '02/02/26',
    timeOfDay: '7:25',
    time: 'Hace 3 meses'
  },
  {
    id: 4,
    type: 'receipt',
    title: 'Recibo de agua generado',
    accountNumber: '0001-0002-0003',
    period: 'Periodo',
    amount: '$3.50',
    date: '02/08/26',
    timeOfDay: '14:35',
    time: 'Hace 4 meses'
  },
  {
    id: 5,
    type: 'sensor',
    title: 'Lectura de sensores simulada',
    ph: 4.50,
    tankLevel: 75,
    date: '05/05/2026',
    timeOfDay: '13:55',
    time: 'Hace 4 meses'
  },
  {
    id: 6,
    type: 'sensor',
    title: 'Calibración de sensor de pH completada',
    details: 'Estación Central Norte - Margen de error 0.02% - 10/05/2026 - 09:15',
    time: 'Hace 5 meses'
  },
  {
    id: 7,
    type: 'receipt',
    title: 'Emisión masiva de facturación mensual',
    details: '1,248 recibos emitidos para ADESCO El Espino - 01/05/2026 - 00:01',
    time: 'Hace 5 meses'
  }
];

const SystemActivityLog = () => {
  const [activities, setActivities] = useState(INITIAL_ACTIVITIES);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Simulación de petición asíncrona (Mock con setTimeout)
  const handleRefresh = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);

    setTimeout(() => {
      // Simular nuevos eventos con valores numéricos inyectados
      const now = new Date();
      const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const formattedTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const newActivity = {
        id: Date.now(),
        type: 'sensor',
        title: 'Lectura de sensores simulada',
        ph: 7.50,
        tankLevel: 100,
        date: formattedDate,
        timeOfDay: formattedTime,
        time: 'Hace unos segundos'
      };

      setActivities(prev => [newActivity, ...prev]);
      setIsRefreshing(false);
    }, 750);
  };

  return (
    <div className="system-activity-card">
      {/* Header */}
      <div className="activity-card-header">
        <div className="activity-title-group">
          <h2 className="activity-main-title">Actividad del sistema</h2>
          <p className="activity-subtitle">
            Eventos del sistema y acciones adminstrativas en tiempo real:
          </p>
        </div>
        <button
          className={`btn-activity-refresh ${isRefreshing ? 'is-loading' : ''}`}
          onClick={handleRefresh}
          disabled={isRefreshing}
          aria-label="Actualizar actividad"
        >
          <svg
            className={`refresh-icon-svg ${isRefreshing ? 'spin-animation' : ''}`}
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
          </svg>
          <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
        </button>
      </div>

      {/* Contenedor con altura fija y scroll vertical encapsulado */}
      <div className="activity-scroll-container">
        <ul className="activity-timeline-list">
          {activities.map((item, index) => (
            <ActivityItem
              key={item.id}
              item={item}
              isLast={index === activities.length - 1}
            />
          ))}
        </ul>
      </div>
    </div>
  );
};

export default SystemActivityLog;
