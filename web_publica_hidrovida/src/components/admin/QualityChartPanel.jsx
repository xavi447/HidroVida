import React, { useState, useMemo, useContext } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  YAxis, 
  XAxis, 
  Tooltip 
} from 'recharts';
import { DataContext } from '../../App';
import './QualityChartPanel.css';

// Nombres cortos de meses en español para formatear fechas
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Generador de datos dinámicos basados en la fecha actual del sistema
// Simula fluctuaciones realistas de pH dentro del rango seguro (6.6 a 7.6)
const generateDynamicData = (daysCount, currentPh) => {
  const result = [];
  const today = new Date();
  
  // Perfil base de variación para dar una curva natural y reconocible
  const variancePattern = [0.0, -0.4, -0.3, 0.1, 0.1, -0.4, -0.1, -0.1, 0.2, -0.1, 0.4, 0.3, 0.0, -0.3, 0.4];

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    
    const day = d.getDate();
    const month = MESES[d.getMonth()];
    const fechaLabel = `${day} ${month}`;

    if (i === 0 && currentPh !== null && currentPh !== undefined) {
      // El último punto siempre es el pH en tiempo real de la base de datos / sensor
      result.push({ fecha: fechaLabel, ph: Number(currentPh), timestamp: d.toISOString() });
    } else {
      const patternIdx = (daysCount - 1 - i) % variancePattern.length;
      const basePh = 7.0 + variancePattern[patternIdx];
      result.push({ 
        fecha: fechaLabel, 
        ph: Number(basePh.toFixed(1)),
        timestamp: d.toISOString()
      });
    }
  }

  return result;
};

/**
 * QualityChartPanel
 * @param {Array} data - (Opcional) Arreglo de lecturas proveniente de la Base de Datos o API.
 *                       Estructura esperada: [{ fecha: '1 Sep', ph: 7.2 }, ...] o [{ timestamp, ph }, ...]
 * @param {Function} onRangeChange - (Opcional) Callback ejecutado al cambiar el filtro para consultar a la BD.
 */
const QualityChartPanel = ({ data = null, onRangeChange = null }) => {
  // Sincronización en tiempo real con el contexto global
  const { phData } = useContext(DataContext) || {};

  // Estado local para el filtro de rango de días
  const [rangeFilter, setRangeFilter] = useState('15d');

  const daysCount = useMemo(() => {
    switch (rangeFilter) {
      case '7d': return 7;
      case '30d': return 30;
      case '15d':
      default: return 15;
    }
  }, [rangeFilter]);

  // Manejar el cambio de rango (preparado para solicitar datos a una API/BD)
  const handleRangeChange = (newRange) => {
    setRangeFilter(newRange);
    if (onRangeChange) {
      onRangeChange(newRange);
    }
  };

  // Datos reactivos: Si se pasan datos externos de la Base de Datos, se usan directamente;
  // de lo contrario, se generan dinámicamente según la fecha actual del sistema.
  const chartData = useMemo(() => {
    if (data && Array.isArray(data) && data.length > 0) {
      // Normalizar datos de la BD si traen timestamp o date
      return data.map((item) => {
        let label = item.fecha;
        if (!label && item.timestamp) {
          const d = new Date(item.timestamp);
          label = `${d.getDate()} ${MESES[d.getMonth()]}`;
        }
        return {
          fecha: label || 'N/D',
          ph: Number(item.ph ?? item.value ?? 7.0)
        };
      });
    }

    // Generar dinámicamente con fechas de hoy hacia atrás
    return generateDynamicData(daysCount, phData);
  }, [data, daysCount, phData]);

  // Tooltip personalizado elegante y legible
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="quality-chart-tooltip">
          <span className="tooltip-date-label">{label}</span>
          <span className="tooltip-ph-value">pH: <strong>{Number(payload[0].value).toFixed(2)}</strong></span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="quality-chart-panel">
      {/* Encabezado con título, subtítulo y selector de rango */}
      <div className="quality-panel-header">
        <div className="quality-panel-titles">
          <h2 className="quality-panel-title">Calidad del agua - Resumen</h2>
          <p className="quality-panel-subtitle">Lecturas de PH en tiempo real</p>
        </div>

        <div className="quality-panel-filter-wrapper">
          <select 
            id="quality-range-select"
            className="quality-panel-select"
            value={rangeFilter}
            onChange={(e) => handleRangeChange(e.target.value)}
          >
            <option value="7d">Últimos 7 días</option>
            <option value="15d">Últimos 15 días</option>
            <option value="30d">Últimos 30 días</option>
          </select>
        </div>
      </div>

      {/* Gráfico principal LineChart */}
      <div className="quality-chart-body" style={{ width: '100%', position: 'relative', overflow: 'hidden', minWidth: 0, minHeight: 340 }}>
        <ResponsiveContainer width="100%" height={340} minWidth={0} minHeight={0} debounce={50}>
          <LineChart 
            data={chartData} 
            margin={{ top: 25, right: 30, left: 10, bottom: 45 }}
          >
            {/* Eje Y bloqueado estrictamente entre 4 y 10 con ticks enteros */}
            <YAxis 
              domain={[4, 10]} 
              ticks={[4, 5, 6, 7, 8, 9, 10]}
              axisLine={{ stroke: '#1e293b', strokeWidth: 1.5 }}
              tickLine={false}
              tick={{ fill: '#0f172a', fontSize: 13, fontWeight: 600 }}
              width={35}
            />

            {/* Eje X distribuyendo y formateando fechas inclinadas a -45° */}
            <XAxis 
              dataKey="fecha" 
              axisLine={{ stroke: '#1e293b', strokeWidth: 1.5 }}
              tickLine={false}
              interval="preserveStartEnd"
              angle={-45}
              textAnchor="end"
              dy={8}
              dx={-2}
              tick={{ fill: '#0f172a', fontSize: 12, fontWeight: 600 }}
            />

            <Tooltip content={<CustomTooltip />} />

            {/* Línea con puntos circulares sólidos idénticos al diseño */}
            <Line
              type="linear"
              dataKey="ph"
              stroke="#1b2e4b"
              strokeWidth={1.8}
              dot={{ 
                r: 5.5, 
                fill: '#1b2e4b', 
                stroke: '#1b2e4b', 
                strokeWidth: 1 
              }}
              activeDot={{ 
                r: 7.5, 
                fill: '#29BDB5', 
                stroke: '#1b2e4b', 
                strokeWidth: 2 
              }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default QualityChartPanel;
