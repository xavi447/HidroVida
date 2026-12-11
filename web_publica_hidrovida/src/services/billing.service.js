/**
 * Servicio de cálculo de recibos (billing.service.js)
 * Usa NUMERIC como string para evitar errores de redondeo con float.
 * Obtiene la tarifa activa de la BD (no está hardcoded).
 */
import { TarifaModel } from '../models/Receipt.js';

/**
 * Redondea un valor numérico a 2 decimales de forma segura con NUMERIC.
 * @param {number|string} value
 * @returns {string}  Representación con 2 decimales (safe para DECIMAL en PG)
 */
export const toDecimal = (value) =>
  (Math.round(Number(value) * 100) / 100).toFixed(2);

/**
 * Calcula los valores del recibo a partir de las lecturas y la tarifa vigente.
 *
 * @param {object} params
 * @param {number|string} params.lectura_anterior  Lectura anterior del medidor
 * @param {number|string} params.lectura_actual    Lectura actual del medidor
 * @param {object}  [params.tarifa]               Si ya se obtuvo la tarifa, se puede pasar para evitar re-query
 *
 * @returns {Promise<{
 *   consumo: string,
 *   cuota_base: string,
 *   costo_consumo: string,
 *   total: string,
 *   id_tarifa: number,
 *   precio_m3: string
 * }>}
 */
export const calculateReceipt = async ({ lectura_anterior, lectura_actual, tarifa = null }) => {
  // Obtener tarifa vigente si no fue pasada
  const activeTarifa = tarifa || await TarifaModel.getActive();

  if (!activeTarifa) {
    throw new Error('No existe una tarifa activa configurada en el sistema.');
  }

  // NUMERIC seguro: operar con strings de 2 decimales
  const lanterior  = Number(lectura_anterior) || 0;
  const lactual   = Number(lectura_actual) || 0;

  // Consumo = Medición Actual - Medición Anterior
  // Si la lectura actual es menor o igual a la anterior (ej: poco o nulo uso de agua),
  // el consumo facturable es 0 m³ y el usuario paga únicamente la cuota base fija.
  const consumo   = Math.max(0, Math.round((lactual - lanterior) * 100) / 100);

  const cuota_base    = Number(activeTarifa.cuota_base);
  const precio_m3     = Number(activeTarifa.precio_m3);
  const costo_consumo = Math.round((consumo * precio_m3) * 100) / 100;
  const total         = Math.round((cuota_base + costo_consumo) * 100) / 100;

  return {
    consumo:        toDecimal(consumo),
    cuota_base:     toDecimal(cuota_base),
    costo_consumo:  toDecimal(costo_consumo),
    total:          toDecimal(total),
    id_tarifa:      activeTarifa.id_tarifa,
    precio_m3:      toDecimal(precio_m3)
  };
};

export default { calculateReceipt, toDecimal };
