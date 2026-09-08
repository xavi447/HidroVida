/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import alvertenciaIcon from '../assets/Alvertencia.svg';
import notificacionIcon from '../assets/notificacion.svg';

export const alertas = [
  {
    id: 1,
    tipo: 'red',
    // Aca va el icono svg llamado Alvertencia.svg
    icono: alvertenciaIcon,
    titulo: 'Corte de agua inmediato',
    fecha: '22 de abril de 8:00 a.m a 2:00 p.m.',
    zona: 'Zona norte, Caserío I, La loma.',
    motivo: 'Fuga de agua a gran escala en tubería principal.',
    descripcion:
      'Estimados usuarios, se realizará una interrupción del servicio de agua, debido a una fuga en la tubería principal. Trabajaremos para reestablecer el servicio lo antes posible.',
  },
  {
    id: 2,
    tipo: 'yellow',
    // Aca va el icono svg llamado notificacion.svg
    icono: notificacionIcon,
    titulo: 'Corte próxima semana',
    fecha: 'Lunes 28 de abril; todo el día.',
    zona: 'Todo el cantón.',
    motivo: 'Mantenimiento de tubería principal.',
    descripcion: null,
  },
];

export default function Alertas() {
  return (
    <div className="alertas-page">
      <div className="alertas-list">
        {alertas.length === 0 ? (
          <div className="alertas-empty-state" style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
            <h3>No hay alertas vigentes</h3>
            <p>El servicio opera con normalidad en todas las zonas.</p>
          </div>
        ) : (
          alertas.map((alerta) => (
          <div
            key={alerta.id}
            className={`alertas-card alert-card-${alerta.tipo}`}
            id={`alerta-card-${alerta.id}`}
          >
            {/* Icono izquierdo */}
            <div className="alertas-card-icon-wrap">
              <img
                src={alerta.icono}
                alt={alerta.tipo === 'red' ? 'Advertencia' : 'Notificación'}
                className="alertas-card-svg-icon"
              />
            </div>

            {/* Contenido */}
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
