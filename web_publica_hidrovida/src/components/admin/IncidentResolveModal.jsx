import React, { useState, useEffect } from 'react';

const IncidentResolveModal = ({ incident, onClose, onConfirmResolve }) => {
  const [solucion, setSolucion] = useState('');
  const [fecha, setFecha] = useState('');
  const [errors, setErrors] = useState({ solucion: false, fecha: false });
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (showConfirm) {
          setShowConfirm(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [showConfirm, onClose]);

  if (!incident) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      if (showConfirm) {
        setShowConfirm(false);
      } else {
        onClose();
      }
    }
  };

  const handleResolveClick = (e) => {
    e.preventDefault();
    const isSolucionEmpty = !solucion || solucion.trim() === '';
    const isFechaEmpty = !fecha || fecha.trim() === '';

    if (isSolucionEmpty || isFechaEmpty) {
      setErrors({
        solucion: isSolucionEmpty,
        fecha: isFechaEmpty
      });
      return;
    }

    setErrors({ solucion: false, fecha: false });
    setShowConfirm(true);
  };

  const handleConfirmAction = () => {
    onConfirmResolve(incident.id || incident.id_incidencia, {
      solucion: solucion.trim(),
      fecha_resolucion: fecha
    });
  };

  const formatPriority = (p) => {
    if (!p) return 'Media';
    const str = String(p).trim();
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const contactNombre = incident.usuario?.nombre || 'Usuario Registrado';
  const contactTel = incident.usuario?.telefono || '0000-0000';

  return (
    <div
      className="inc-modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose?.(); }}
    >
      <div
        className="inc-resolve-container"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <button 
          className="inc-resolve-close-btn" 
          onClick={onClose} 
          title="Cerrar"
          aria-label="Cerrar"
        >
          X
        </button>

        <h3 className="inc-resolve-header-title">
          Detalles de resolucion de<br />incidencia
        </h3>

        <div className="inc-resolve-content">
          <div className="inc-resolve-field">
            <span className="inc-resolve-label">Tipo de incidencia :</span>
            <span className="inc-resolve-value">{incident.categoria || incident.tipo || 'Sin categoría'}</span>
          </div>

          <div className="inc-resolve-field">
            <span className="inc-resolve-label">Descripcion del problema :</span>
            <span className="inc-resolve-value">{incident.descripcion || 'Sin descripción'}</span>
          </div>

          <div className="inc-resolve-field">
            <span className="inc-resolve-label">Datos de contacto:</span>
            <span className="inc-resolve-value">{contactNombre} - Tel: {contactTel}</span>
          </div>

          <div className="inc-resolve-field">
            <span className="inc-resolve-label">Prioridad:</span>
            <span className="inc-resolve-value">{formatPriority(incident.prioridad)}</span>
          </div>

          <div className="inc-resolve-field">
            <span className="inc-resolve-label">Zona afectada:</span>
            <span className="inc-resolve-value">{incident.zona || incident.zona_afectada || 'General'}</span>
          </div>

          <div className="inc-resolve-field">
            <span className="inc-resolve-label">Estado actual:</span>
            <span className="inc-resolve-value">{incident.estado || 'Pendiente'}</span>
          </div>

          <div className="inc-resolve-input-group">
            <label htmlFor="inc-resolve-solucion" className="inc-resolve-label">Descripcion de la solucion:*</label>
            <textarea
              id="inc-resolve-solucion"
              className={`inc-resolve-textarea ${errors.solucion ? 'field-error' : ''}`}
              placeholder="Describe las acciones realizadas para resolver la incidencia ..."
              value={solucion}
              onChange={(e) => {
                setSolucion(e.target.value);
                if (errors.solucion) setErrors(prev => ({ ...prev, solucion: false }));
              }}
              rows={3}
            />
            {errors.solucion && (
              <span className="inc-resolve-error-msg">Informacion obligatoria</span>
            )}
          </div>

          <div className="inc-resolve-input-group">
            <label htmlFor="inc-resolve-fecha" className="inc-resolve-label">Fecha de resolucion:*</label>
            <input
              id="inc-resolve-fecha"
              type="date"
              className={`inc-resolve-date-input ${errors.fecha ? 'field-error' : ''}`}
              value={fecha}
              onChange={(e) => {
                setFecha(e.target.value);
                if (errors.fecha) setErrors(prev => ({ ...prev, fecha: false }));
              }}
            />
            {errors.fecha && (
              <span className="inc-resolve-error-msg">Informacion obligatoria</span>
            )}
          </div>
        </div>

        <div className="inc-resolve-buttons-row">
          <button type="button" className="inc-resolve-btn-cancel" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="inc-resolve-btn-submit" onClick={handleResolveClick}>
            Resolver
          </button>
        </div>

        {showConfirm && (
          <div className="inc-confirm-overlay" role="presentation">
            <div
              className="inc-confirm-card"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <h4 className="inc-confirm-title">¿Confirmar resolucion?</h4>
              <p className="inc-confirm-desc">
                ¿Esta seguro que quiere marcar esta incidencia como resuelta?
              </p>
              <div className="inc-confirm-buttons">
                <button 
                  type="button" 
                  className="inc-resolve-btn-cancel" 
                  onClick={() => setShowConfirm(false)}
                >
                  Cancelar
                </button>
                <button 
                  type="button" 
                  className="inc-resolve-btn-submit" 
                  onClick={handleConfirmAction}
                >
                  Resolver
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default IncidentResolveModal;

