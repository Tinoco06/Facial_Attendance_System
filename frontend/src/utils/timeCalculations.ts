/**
 * Utilidades para calculos de tiempo y asistencia
 * Centraliza logica de calculos relacionados con horas y dias laborables
 */

/**
 * Calcula las horas trabajadas entre hora de entrada y salida
 * @param entrada - Hora de entrada en formato HH:MM:SS o HH:MM
 * @param salida - Hora de salida en formato HH:MM:SS o HH:MM
 * @returns String formateado (Xh Ym) o '--' si faltan datos
 */
export const calcularHorasTrabajadas = (entrada?: string, salida?: string): string => {
  if (!entrada || !salida) return '--';

  try {
    const [horaE, minE] = entrada.split(':').map(Number);
    const [horaS, minS] = salida.split(':').map(Number);

    const entradaMinutos = horaE * 60 + minE;
    const salidaMinutos = horaS * 60 + minS;

    const diferencia = salidaMinutos - entradaMinutos;

    if (diferencia <= 0) return '--';

    const horas = Math.floor(diferencia / 60);
    const minutos = diferencia % 60;

    return `${horas}h ${minutos}m`;
  } catch (error) {
    return '--';
  }
};

/**
 * Calcula los dias laborables (lunes a viernes) en un rango de fechas
 * @param fechaInicio - Fecha inicio en formato YYYY-MM-DD
 * @param fechaFin - Fecha fin en formato YYYY-MM-DD
 * @returns Numero de dias laborables o 0 si hay error
 */
export const calcularDiasLaborablesEnRango = (
  fechaInicio: string,
  fechaFin: string
): number => {
  try {
    const inicio = new Date(fechaInicio + 'T00:00:00');
    const fin = new Date(fechaFin + 'T00:00:00');

    if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) {
      return 0;
    }

    const fechaIni = inicio <= fin ? inicio : fin;
    const fechaFinal = inicio <= fin ? fin : inicio;

    let diasLaborables = 0;
    const fechaActual = new Date(fechaIni);

    while (fechaActual <= fechaFinal) {
      const diaSemana = fechaActual.getDay();
      // Lunes (1) a Viernes (5) son dias laborables
      if (diaSemana >= 1 && diaSemana <= 5) {
        diasLaborables++;
      }
      fechaActual.setDate(fechaActual.getDate() + 1);
    }

    return Math.max(0, diasLaborables);
  } catch (error) {
    console.error('Error calculando dias laborables:', error);
    return 0;
  }
};

/**
 * Calcula la diferencia en minutos entre dos horas
 * @param horaInicio - Hora inicio en formato HH:MM:SS o HH:MM
 * @param horaFin - Hora fin en formato HH:MM:SS o HH:MM
 * @returns Diferencia en minutos o 0 si hay error
 */
export const calcularDiferenciaMinutos = (horaInicio: string, horaFin: string): number => {
  try {
    const [horaI, minI] = horaInicio.split(':').map(Number);
    const [horaF, minF] = horaFin.split(':').map(Number);

    const minutosInicio = horaI * 60 + minI;
    const minutosFin = horaF * 60 + minF;

    return minutosFin - minutosInicio;
  } catch (error) {
    return 0;
  }
};
