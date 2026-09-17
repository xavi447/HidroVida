/* eslint-disable react-refresh/only-export-components */
import React, { useContext } from 'react';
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

export default function Alertas() {
  const { alertsData } = useContext(DataContext) || {};
  const currentAlerts = alertsData || alertas;

  return (
    <div className="alertas-page">
      <div className="alertas-list">
        {currentAlerts.length === 0 ? (
          <div className="alertas-empty-state" style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
            <h3>No hay alertas vigentes</h3>
            <p>El servicio opera con normalidad en todas las zonas.</p>
          </div>
        ) : (
          currentAlerts.map((alerta) => (
            <div
              key={alerta.id}
              className={`alertas-card alert-card-${alerta.tipo}`}
              id={`alerta-card-${alerta.id}`}
            >
              <div className="alertas-card-icon-wrap">
                <img
                  src={alerta.icono}
                  alt={alerta.tipo === 'red' ? 'Advertencia' : alerta.tipo === 'blue' ? 'Información' : 'Notificación'}
                  className="alertas-card-svg-icon"
                />
              </div>

              <div className="alertas-card-content">
                <div className="alertas-card-title">{alerta.titulo}</div>
                <div className="alertas-card-fecha">{alerta.fecha}</div>
                <div className="alertas-card-meta">
                  <span>
                    <strong>Zona afectada:</strong> {alerta.zona}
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
          )))}
      </div>
    </div>
  );
}
