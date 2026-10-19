import React, { useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, YAxis, XAxis } from 'recharts';
import { DataContext } from '../../App';
import iconGota from '../../assets/icon-gota usuario.svg';
import iconEstaciones from '../../assets/Estaciones_Activas.svg';
import iconAlertas from '../../assets/Alertas_Activas_Admindash.svg';
import iconPerfil from '../../assets/icon-perfil.svg';
import './Card.css';

// Sub-componente ProgressBar
export const ProgressBar = ({ percentage = 68, label = 'Nivel promedio de tanque' }) => {
  const safePercentage = Math.min(Math.max(percentage, 0), 100);

  return (
    <div className="card-progressbar-wrapper">
      <div className="card-progressbar-header">
        <span className="card-progressbar-label">{label}</span>
        <span className="card-progressbar-value">{safePercentage}%</span>
      </div>
      <div className="card-progressbar-track">
        <div 
          className="card-progressbar-fill" 
          style={{ width: `${safePercentage}%` }}
        />
      </div>
    </div>
  );
};

// Datos base para la silueta del mini-gráfico Sparkline
const defaultSparklineData = [
  { fecha: '1', ph: 4.8 },
  { fecha: '2', ph: 6.4 },
  { fecha: '3', ph: 6.5 },
  { fecha: '4', ph: 7.6 },
  { fecha: '5', ph: 5.5 },
  { fecha: '6', ph: 6.5 },
  { fecha: '7', ph: 6.4 },
  { fecha: '8', ph: 6.0 },
  { fecha: '9', ph: 6.4 },
  { fecha: '10', ph: 6.4 },
];

// Sub-componente Sparkline
export const Sparkline = ({ 
  data = defaultSparklineData,
  strokeColor = '#29BDB5' 
}) => {
  return (
    <div className="card-sparkline-container" style={{ width: '100%', position: 'relative', overflow: 'hidden', minWidth: 0, minHeight: 50 }}>
      <ResponsiveContainer width="100%" height={50} minWidth={0} minHeight={0} debounce={50}>
        <LineChart data={data} margin={{ top: 5, right: 2, left: 2, bottom: 2 }}>
          <YAxis domain={[4, 10]} hide={true} />
          <XAxis dataKey="fecha" hide={true} />
          <Line
            type="monotone"
            dataKey="ph"
            stroke={strokeColor}
            strokeWidth={2.2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

// Componente Genérico Card
export const Card = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  valueColor,
  actionText,
  actionTo,
  onActionClick,
  children,
  className = ''
}) => {
  const navigate = useNavigate();

  const handleAction = () => {
    if (onActionClick) {
      onActionClick();
    } else if (actionTo) {
      navigate(actionTo);
    }
  };

  // Lógica condicional de CSS para pintar la tendencia (trend)
  const renderTrend = () => {
    if (!trend) return null;

    let isPositive = false;
    let trendText = '';

    if (typeof trend === 'object') {
      isPositive = trend.isPositive ?? (String(trend.value).startsWith('+') || !String(trend.value).startsWith('-'));
      trendText = trend.value;
    } else {
      trendText = String(trend);
      isPositive = trendText.startsWith('+') || !trendText.startsWith('-');
    }

    const trendClass = isPositive ? 'trend-positive' : 'trend-negative';

    return (
      <div className={`card-trend-badge ${trendClass}`}>
        <span className="trend-arrow">{isPositive ? '↑' : '↓'}</span>
        <span className="trend-text">{trendText}</span>
      </div>
    );
  };

  return (
    <div className={`admin-summary-card ${className}`}>
      <div className="card-top-header">
        {icon && (
          <div className="card-icon-container">
            {typeof icon === 'string' ? (
              <img src={icon} alt={title || 'Icono'} className="card-icon-img" />
            ) : (
              icon
            )}
          </div>
        )}

        <div className="card-main-info">
          {title && <span className="card-title-text">{title}</span>}
          
          <div className="card-value-row">
            {value !== undefined && (
              <h3 
                className="card-value-display"
                style={valueColor ? { color: valueColor } : {}}
              >
                {value}
              </h3>
            )}
            {renderTrend()}
          </div>

          {subtitle && <span className="card-subtitle-text">{subtitle}</span>}
        </div>
      </div>

      <div className="card-bottom-content">
        {children}

        {actionText && (
          <button 
            type="button" 
            className="card-action-btn"
            onClick={handleAction}
          >
            <span>{actionText}</span>
          </button>
        )}
      </div>
    </div>
  );
};

// Tarjeta 1: Estado General del Agua (Dinámica con DataContext phData)
export const EstadoAguaCard = ({ ph, status }) => {
  const { phData } = useContext(DataContext) || {};
  const effectivePh = ph !== undefined 
    ? Number(ph) 
    : (phData !== null && phData !== undefined ? Number(phData) : 7.50);
  const currentPhFormatted = effectivePh.toFixed(2);

  // Determinar dinámicamente estado y color según el valor de pH
  let statusText = status;
  let statusColor = '#29BDB5';

  if (!statusText) {
    if (effectivePh >= 6.5 && effectivePh <= 8.5) {
      statusText = 'SEGURO';
      statusColor = '#29BDB5';
    } else if ((effectivePh >= 5.5 && effectivePh < 6.5) || (effectivePh > 8.5 && effectivePh <= 9.5)) {
      statusText = 'PRECAUCIÓN';
      statusColor = '#F5A623';
    } else {
      statusText = 'PELIGRO';
      statusColor = '#D0021B';
    }
  }

  // Sparkline dinámico que actualiza el último punto con el pH actual
  const sparklineData = useMemo(() => {
    const data = [...defaultSparklineData];
    data[data.length - 1] = { fecha: '10', ph: effectivePh };
    return data;
  }, [effectivePh]);

  return (
    <Card
      title="Estado General del agua"
      value={statusText}
      valueColor={statusColor}
      subtitle={`PH actual: ${currentPhFormatted}`}
      icon={iconGota}
      className="card-estado-agua"
    >
      <Sparkline data={sparklineData} strokeColor={statusColor} />
    </Card>
  );
};

// Tarjeta 2: Estaciones Activas (Dinámica sincronizada con tankLevel de App.jsx)
export const EstacionesActivasCard = ({ stationsActive = 24, totalStations = 28, percentage }) => {
  const { tankLevel } = useContext(DataContext) || {};

  // Nivel dinámico sincronizado con DataContext / App.jsx (fallback a 68 si no está definido)
  const currentTankLevel = percentage !== undefined 
    ? percentage 
    : (tankLevel !== null && tankLevel !== undefined ? tankLevel : 68);

  return (
    <Card
      title="Estaciones activas"
      value={stationsActive}
      subtitle={`De ${totalStations} estaciones`}
      icon={iconEstaciones}
      className="card-estaciones-activas"
    >
      <ProgressBar percentage={currentTankLevel} label="Nivel promedio de tanque" />
    </Card>
  );
};

// Tarjeta 3: Alertas Activas (Dinámica sincronizada con DataContext / Alertas.jsx)
export const AlertasActivasCard = ({ count, alerts }) => {
  const { alertsData } = useContext(DataContext) || {};
  const currentList = alerts || alertsData || [];

  // Contar dinámicamente las alertas que requieren atención (rojas y amarillas)
  const activeCount = count !== undefined 
    ? count 
    : currentList.filter(a => a.severity === 'ALTA' || a.tipo === 'red' || a.severity === 'MEDIA' || a.tipo === 'yellow').length;

  const subtitle = activeCount === 1 ? 'Requiere atención' : 'Requieren atención';

  return (
    <Card
      title="Alertas activas"
      value={activeCount}
      subtitle={subtitle}
      icon={iconAlertas}
      actionText="Ver todas las alertas →"
      onActionClick={(e) => e?.preventDefault?.()}
      className="card-alertas-activas"
    />
  );
};

// Tarjeta 4: Usuarios Registrados (Demostración de lógica condicional trend)
export const UsuariosRegistradosCard = ({ trend = '+12%', isPositive = true, value = '1,248' }) => {
  return (
    <Card
      title="Usuarios registrados"
      value={value}
      subtitle="En el último mes"
      icon={iconPerfil}
      trend={typeof trend === 'object' ? trend : { value: trend, isPositive }}
      className="card-usuarios-registrados"
    />
  );
};

export default Card;
