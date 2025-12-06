/**
 * Constantes globales del sistema
 * @module config/constants
 */

module.exports = {
  /**
   * Hora límite para considerar a un empleado como presente (a tiempo)
   * Si llega después de esta hora, se considera "tarde"
   * Formato: HH:MM:SS
   */
  HORA_LIMITE_ENTRADA: '08:05:00',

  /**
   * Minutos de tolerancia después de las 8:00 AM
   */
  TOLERANCIA_MINUTOS: 5,
};
