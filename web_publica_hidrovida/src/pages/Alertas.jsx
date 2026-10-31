import React, { useContext, useEffect } from 'react';
import { DataContext } from '../App';
import alvertenciaIcon from '../assets/Alvertencia.svg';
import notificacionIcon from '../assets/notificacion.svg';
import infoIcon from '../assets/info.svg';

export const alertas = [
  {
    id: 1,
    tipo: 'red',
    severity: 'ALTA',
    icono: alvertenciaIcon,
    titulo: 'Alerta activa',
    fecha: 'Corte de agua hoy\n2:00 p.m. - 6:00 p.m.',
    zona: 'Sector Norte / Este.',
    motivo: 'Reparación de válvula en tubería matriz.',
    descripcion:
      'Estimados usuarios, se realizará una interrupción del servicio de agua, debido a una fuga en la tubería principal. Trabajaremos para restablecer el servicio lo antes posible.',
  },
  {
    id: 2,
    tipo: 'yellow',
    severity: 'MEDIA',
    icono: notificacionIcon,
    titulo: 'Próximo corte',
    fecha: 'Lunes 28 de abril;\ntodo el día.',
    zona: 'Todo el cantón.',
    motivo: 'Mantenimiento de tubería principal.',
    descripcion: 'Mantenimiento preventivo programado en la red de acueducto.',
  },
  {
    id: 3,
    tipo: 'blue',
    severity: 'INFO',
    icono: infoIcon,
    titulo: 'Información',
    fecha: 'Esta semana',
    zona: 'Comunidad Central.',
    motivo: 'Asamblea general informativa.',
    descripcion: 'Reunión de ADESCO\nen Cede.',
  },
  {
    id: 4,
    tipo: 'blue',
    severity: 'INFO',
    icono: infoIcon,
    titulo: 'Información',
    fecha: 'Esta semana',
    zona: 'Comunidad Central.',
    motivo: 'Asamblea general informativa.',
    descripcion: 'Reunión informativa',
  },
];

export const getAlertColor = (alerta) => {
  const raw = (alerta?.tipo || alerta?.tipo_alerta || alerta?.severity || 'blue').toLowerCase();
  if (raw === 'alta' || raw === 'red' || raw === 'rojo') return 'red';
  if (raw === 'media' || raw === 'yellow' || raw === 'amarillo') return 'yellow';
  if (raw === 'baja' || raw === 'blue' || raw === 'azul') return 'blue';
  if (raw === 'info' || raw === 'green' || raw === 'verde') return 'green';
  return 'blue';
};

export const getAlertIcon = (alerta) => {
  if (alerta?.icono) return alerta.icono;
  const color = getAlertColor(alerta);
  if (color === 'red') return alvertenciaIcon;
  if (color === 'yellow') return notificacionIcon;
  return infoIcon;
};

export default function Alertas() {
  const { alertsData, refreshAlerts } = useContext(DataContext) || {};
  const currentAlerts = alertsData || alertas;

  useEffect(() => {
    if (refreshAlerts) refreshAlerts();
  }, [refreshAlerts]);

  return (
    <div className="alertas-page">
      <div className="alertas-list">
        {currentAlerts.length === 0 ? (
          <div className="alertas-empty-state" style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
            <h3>No hay alertas vigentes</h3>
            <p>El servicio opera con normalidad en todas las zonas.</p>
          </div>
        ) : (
          currentAlerts.map((alerta) => {
            const cardColor = getAlertColor(alerta);
            const cardIcon = getAlertIcon(alerta);
            const cardId = alerta.id || alerta.id_alerta || Math.random();
            const altText = cardColor === 'red' ? 'Advertencia' : cardColor === 'blue' ? 'Información' : 'Notificación';
            const displayDate = alerta.fecha || (alerta.fecha_evento ? `${String(alerta.fecha_evento).split('T')[0]}${alerta.hora_inicio ? ` | ${alerta.hora_inicio}` : ''}` : '');
            const displayZone = alerta.zona || alerta.zona_afectada || 'General';

            return (
              <div
                key={cardId}
                className={`alertas-card alert-card-${cardColor}`}
                id={`alerta-card-${cardId}`}
              >
                <div className="alertas-card-icon-wrap">
                  <img
                    src={cardIcon}
                    alt={altText}
                    className="alertas-card-svg-icon"
                    onError={(e) => {
                      if (cardColor === 'red') e.currentTarget.src = alvertenciaIcon;
                      else if (cardColor === 'yellow') e.currentTarget.src = notificacionIcon;
                      else e.currentTarget.src = infoIcon;
                    }}
                  />
                </div>

                <div className="alertas-card-content">
                  <div className="alertas-card-title">{alerta.titulo}</div>
                  <div className="alertas-card-fecha">{displayDate}</div>
                  <div className="alertas-card-meta">
                    <span>
                      <strong>Zona afectada:</strong> {displayZone}
                    </span>
                    <span>
                      <strong>Motivo:</strong> {alerta.motivo}
                    </span>
                  </div>
                  {alerta.descripcion && (
                    <p className="alertas-card-desc">{alerta.descripcion}</p>
                  )}
                </div>
              </div>
            );
          }))}
      </div>
    </div>
  );
}
