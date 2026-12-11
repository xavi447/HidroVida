import React, { useState } from 'react';
import iconNotificacion from '../../assets/icon-notificacion.svg';
import iconEnviar from '../../assets/Vector (1).svg';
import './AlertPublishForm.css';

const AlertPublishForm = ({ onPublish }) => {
  const [formData, setFormData] = useState({
    tipoAlerta: '',
    zonaAfectada: '',
    titulo: '',
    fecha: '',
    hora: '',
    minuto: '',
    ampm: 'AM',
    motivo: '',
    descripcion: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (submitMessage) {
      setSubmitMessage(null);
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.tipoAlerta) newErrors.tipoAlerta = 'Selecciona el tipo de alerta';
    if (!formData.zonaAfectada.trim()) newErrors.zonaAfectada = 'La zona es requerida';
    if (!formData.titulo.trim()) newErrors.titulo = 'El título es requerido';
    if (!formData.fecha) newErrors.fecha = 'La fecha es requerida';
    if (!formData.hora || formData.hora === 'Hora') newErrors.hora = 'Requerido';
    if (formData.minuto === '' || formData.minuto === undefined || formData.minuto === null || formData.minuto === 'Min') newErrors.minuto = 'Requerido';
    if (!formData.motivo.trim()) newErrors.motivo = 'El motivo es requerido';
    if (!formData.descripcion.trim()) newErrors.descripcion = 'La descripción es requerida';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitMessage(null);

    try {
      if (onPublish) {
        await onPublish(formData);
      } else {
        await new Promise(resolve => setTimeout(resolve, 1500));
      }

      setSubmitMessage({ type: 'success', text: 'Alerta publicada exitosamente.' });

      setFormData({
        tipoAlerta: '',
        zonaAfectada: '',
        titulo: '',
        fecha: '',
        hora: '',
        minuto: '',
        ampm: 'AM',
        motivo: '',
        descripcion: ''
      });
    } catch (error) {
      setSubmitMessage({ type: 'error', text: error.message || 'Error al publicar la alerta. Intenta nuevamente.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="alert-publish-form-container">
      <h3 className="alert-publish-title">
        <img src={iconNotificacion} alt="Alerta" style={{ width: '20px', height: '20px' }} /> Publicar Nueva Alerta de Sistema
      </h3>

      {submitMessage && (
        <div className={`alert-submit-message ${submitMessage.type}`}>
          {submitMessage.text}
        </div>
      )}

      <form className="alert-form" onSubmit={handleSubmit}>
        <div className="alert-form-row">
          <div className="alert-form-group">
            <label htmlFor="alert-tipo">Tipo de Alerta <span className={`required-asterisk ${errors.tipoAlerta ? 'error' : ''}`}>*</span></label>
            <select
              id="alert-tipo"
              name="tipoAlerta"
              value={formData.tipoAlerta}
              onChange={handleChange}
              className={errors.tipoAlerta ? 'input-error' : ''}
            >
              <option value="">Seleccione...</option>
              <option value="ROJO">Alta (Rojo)</option>
              <option value="AMARILLO">Media (Amarillo)</option>
              <option value="AZUL">Baja (Azul)</option>
              <option value="VERDE">Info (Verde)</option>
            </select>
            {errors.tipoAlerta && <span className="error-text">{errors.tipoAlerta}</span>}
          </div>
          <div className="alert-form-group">
            <label htmlFor="alert-zona">Zona Afectada <span className={`required-asterisk ${errors.zonaAfectada ? 'error' : ''}`}>*</span></label>
            <input
              id="alert-zona"
              type="text"
              name="zonaAfectada"
              placeholder="Ej. Zona Norte"
              value={formData.zonaAfectada}
              onChange={handleChange}
              className={errors.zonaAfectada ? 'input-error' : ''}
            />
            {errors.zonaAfectada && <span className="error-text">{errors.zonaAfectada}</span>}
          </div>
        </div>

        <div className="alert-form-group">
          <label htmlFor="alert-titulo">Título de Alerta <span className={`required-asterisk ${errors.titulo ? 'error' : ''}`}>*</span></label>
          <input
            id="alert-titulo"
            type="text"
            name="titulo"
            placeholder="Ej. Corte de agua por mantenimiento"
            value={formData.titulo}
            onChange={handleChange}
            className={errors.titulo ? 'input-error' : ''}
          />
          {errors.titulo && <span className="error-text">{errors.titulo}</span>}
        </div>

        <div className="alert-form-row">
          <div className="alert-form-group">
            <label htmlFor="alert-fecha">Fecha del Evento (Calendario) <span className={`required-asterisk ${errors.fecha ? 'error' : ''}`}>*</span></label>
            <input
              id="alert-fecha"
              type="date"
              name="fecha"
              value={formData.fecha}
              onChange={handleChange}
              className={errors.fecha ? 'input-error' : ''}
            />
            {errors.fecha && <span className="error-text">{errors.fecha}</span>}
          </div>
          <div className="alert-form-group">
            <label htmlFor="alert-hora">Hora de Inicio (AM/PM) <span className={`required-asterisk ${errors.hora || errors.minuto ? 'error' : ''}`}>*</span></label>
            <div className="time-picker">
              <div className="time-select-wrapper">
                <select
                  id="alert-hora"
                  name="hora"
                  value={formData.hora}
                  onChange={handleChange}
                  className={errors.hora ? 'input-error' : ''}
                >
                  <option value="">Hora</option>
                  {[...Array(12)].map((_, i) => {
                    const h = String(i + 1).padStart(2, '0');
                    return (
                      <option key={h} value={h}>{h}</option>
                    );
                  })}
                </select>
              </div>
              <div className="time-select-wrapper">
                <select
                  name="minuto"
                  value={formData.minuto}
                  onChange={handleChange}
                  className={errors.minuto ? 'input-error' : ''}
                >
                  <option value="">Min</option>
                  {[...Array(60)].map((_, i) => {
                    const m = String(i).padStart(2, '0');
                    return (
                      <option key={m} value={m}>{m}</option>
                    );
                  })}
                </select>
              </div>
              <div className="time-select-wrapper">
                <select name="ampm" value={formData.ampm} onChange={handleChange}>
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
            {(errors.hora || errors.minuto) && <span className="error-text">La hora es requerida</span>}
          </div>
        </div>

        <div className="alert-form-group">
          <label htmlFor="alert-motivo">Motivo <span className={`required-asterisk ${errors.motivo ? 'error' : ''}`}>*</span></label>
          <input
            id="alert-motivo"
            type="text"
            name="motivo"
            placeholder="Ej. Reparación de tubería"
            value={formData.motivo}
            onChange={handleChange}
            className={errors.motivo ? 'input-error' : ''}
          />
          {errors.motivo && <span className="error-text">{errors.motivo}</span>}
        </div>

        <div className="alert-form-group">
          <label htmlFor="alert-descripcion">Descripción extendida <span className={`required-asterisk ${errors.descripcion ? 'error' : ''}`}>*</span></label>
          <textarea
            id="alert-descripcion"
            name="descripcion"
            placeholder="Detalles de la alerta..."
            rows="4"
            value={formData.descripcion}
            onChange={handleChange}
            className={errors.descripcion ? 'input-error' : ''}
          />
          {errors.descripcion && <span className="error-text">{errors.descripcion}</span>}
        </div>

        <div className="alert-form-actions">
          <button
            type="submit"
            className="btn-publish"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Publicando...' : (
              <><img src={iconEnviar} alt="Enviar" style={{ width: '16px', height: '16px', filter: 'brightness(0)' }} /> Publicar Alerta</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AlertPublishForm;
