/**
 * Utilidades para formateo de fechas
 * Centraliza toda la logica de formateo usada en el sistema
 */

/**
 * Formatea una fecha a formato ISO local (YYYY-MM-DD)
 * @param fecha - Fecha a formatear
 * @returns String en formato YYYY-MM-DD
 */
export const formatearFechaLocal = (fecha: Date): string => {
  const año = fecha.getFullYear();
  const mes = (fecha.getMonth() + 1).toString().padStart(2, '0');
  const dia = fecha.getDate().toString().padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};

/**
 * Formatea una fecha ISO a formato de display (DD/MM/YYYY)
 * @param fechaISO - Fecha en formato ISO (YYYY-MM-DD)
 * @param locale - Locale para formateo (default: 'es-HN')
 * @returns String en formato DD/MM/YYYY
 */
export const formatearFechaDisplay = (fechaISO: string, locale = 'es-HN'): string => {
  if (!fechaISO) return "";
  const fecha = new Date(fechaISO + 'T00:00:00');
  return fecha.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/**
 * Formatea una fecha a formato largo (Lunes, 1 de enero de 2024)
 * @param fecha - Fecha a formatear
 * @param locale - Locale para formateo (default: 'es-HN')
 * @returns String en formato largo
 */
export const formatearFechaLarga = (fecha: Date, locale = 'es-HN'): string => {
  return fecha.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

/**
 * Formatea una fecha a formato corto sin año (Lunes, 1 de enero)
 * @param fecha - Fecha a formatear
 * @param locale - Locale para formateo (default: 'es-HN')
 * @returns String en formato corto
 */
export const formatearFechaCorta = (fecha: Date, locale = 'es-HN'): string => {
  return fecha.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
};

/**
 * Obtiene la fecha actual en formato ISO local (YYYY-MM-DD)
 * @returns String con la fecha de hoy
 */
export const obtenerFechaHoyISO = (): string => {
  return formatearFechaLocal(new Date());
};

/**
 * Formatea una hora a formato de 12 horas con AM/PM
 * @param hora - Hora en formato HH:MM:SS o HH:MM
 * @returns String en formato hh:mm AM/PM
 */
export const formatearHora12 = (hora: string): string => {
  if (!hora) return '';

  try {
    const [horas, minutos] = hora.split(':').map(Number);
    const periodo = horas >= 12 ? 'PM' : 'AM';
    const horas12 = horas % 12 || 12;
    return `${horas12}:${minutos.toString().padStart(2, '0')} ${periodo}`;
  } catch (error) {
    return hora;
  }
};

/**
 * Formatea la hora actual en formato HH:MM:SS
 * @param fecha - Fecha opcional, usa la actual si no se especifica
 * @param locale - Locale para formateo (default: 'es-HN')
 * @returns String en formato HH:MM:SS
 */
export const formatearHoraActual = (fecha: Date = new Date(), locale = 'es-HN'): string => {
  return fecha.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};
