/**
 * Funciones auxiliares para el manejo de asistencias
 * @module utils/asistenciaHelpers
 */

const { HORA_LIMITE_ENTRADA } = require('../config/constants');

/**
 * Determina el estado de asistencia de un empleado basándose en su hora de entrada
 * @param {string|null} horaEntrada - Hora de entrada en formato HH:MM:SS
 * @returns {string} - 'presente' si llegó a tiempo, 'tarde' si llegó después del límite, 'ausente' si no hay hora
 *
 * @example
 * determinarEstadoAsistencia('08:00:00') // 'presente'
 * determinarEstadoAsistencia('08:05:00') // 'presente'
 * determinarEstadoAsistencia('08:06:00') // 'tarde'
 * determinarEstadoAsistencia('10:00:00') // 'tarde'
 * determinarEstadoAsistencia(null)       // 'ausente'
 */
function determinarEstadoAsistencia(horaEntrada) {
  if (!horaEntrada) {
    return 'ausente';
  }

  // Crear objetos Date con la misma fecha base (solo importa la hora)
  const entrada = new Date(`1970-01-01T${horaEntrada}`);
  const limite = new Date(`1970-01-01T${HORA_LIMITE_ENTRADA}`);

  // Comparar: si llegó a tiempo o antes del límite = presente, sino = tarde
  return entrada <= limite ? 'presente' : 'tarde';
}

module.exports = {
  determinarEstadoAsistencia,
};
