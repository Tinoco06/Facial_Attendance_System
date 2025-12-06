/**
 * Helpers de validación reutilizables para controladores
 * Centralizan lógica común de validación de parámetros
 */

/**
 * Valida y sanitiza parámetros de paginación
 * @param {string|number} limit - Límite de registros por página
 * @param {string|number} offset - Desplazamiento para paginación
 * @param {number} maxLimit - Límite máximo permitido (default: 100)
 * @returns {{ limit: number, offset: number }}
 */
const validarPaginacion = (limit, offset, maxLimit = 100) => {
  const l = parseInt(limit) || 50;
  const o = parseInt(offset) || 0;

  return {
    limit: Math.min(Math.max(l, 1), maxLimit), // Entre 1 y maxLimit
    offset: Math.max(o, 0) // No permitir negativos
  };
};

/**
 * Valida formato de fecha YYYY-MM-DD
 * @param {string} fecha - Fecha a validar
 * @param {boolean} required - Si la fecha es obligatoria
 * @returns {string|null} - Fecha válida o null
 * @throws {Error} - Si el formato es inválido
 */
const validarFecha = (fecha, required = false) => {
  if (!fecha) {
    if (required) {
      throw new Error("La fecha es obligatoria");
    }
    return null;
  }

  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(fecha)) {
    throw new Error("Formato de fecha inválido. Use YYYY-MM-DD");
  }

  // Validar que la fecha sea válida (no 2023-13-45)
  const [year, month, day] = fecha.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error("Fecha inválida");
  }

  return fecha;
};

/**
 * Valida rango de fechas
 * @param {string} fechaInicio - Fecha de inicio
 * @param {string} fechaFin - Fecha de fin
 * @returns {{ fechaInicio: string, fechaFin: string }}
 * @throws {Error} - Si las fechas son inválidas o el rango es incorrecto
 */
const validarRangoFechas = (fechaInicio, fechaFin) => {
  const inicio = validarFecha(fechaInicio, true);
  const fin = validarFecha(fechaFin, true);

  if (new Date(inicio) > new Date(fin)) {
    throw new Error("La fecha de inicio no puede ser mayor a la fecha de fin");
  }

  return { fechaInicio: inicio, fechaFin: fin };
};

/**
 * Valida que un ID sea un número entero positivo
 * @param {string|number} id - ID a validar
 * @param {string} nombreCampo - Nombre del campo para mensajes de error
 * @returns {number} - ID validado como número
 * @throws {Error} - Si el ID es inválido
 */
const validarID = (id, nombreCampo = 'ID') => {
  const numId = parseInt(id);

  if (isNaN(numId) || numId < 1) {
    throw new Error(`${nombreCampo} debe ser un número entero positivo`);
  }

  return numId;
};

/**
 * Valida formato de hora HH:MM:SS o HH:MM
 * @param {string} hora - Hora a validar
 * @param {boolean} required - Si la hora es obligatoria
 * @returns {string|null} - Hora válida o null
 * @throws {Error} - Si el formato es inválido
 */
const validarHora = (hora, required = false) => {
  if (!hora) {
    if (required) {
      throw new Error("La hora es obligatoria");
    }
    return null;
  }

  const regex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
  if (!regex.test(hora)) {
    throw new Error("Formato de hora inválido. Use HH:MM o HH:MM:SS");
  }

  return hora;
};

/**
 * Calcula horas trabajadas entre dos horas
 * Maneja turnos nocturnos (cuando salida < entrada)
 * @param {string} horaEntrada - Hora de entrada (HH:MM:SS o HH:MM)
 * @param {string} horaSalida - Hora de salida (HH:MM:SS o HH:MM)
 * @returns {number} - Horas trabajadas (decimal)
 */
const calcularHorasTrabajadas = (horaEntrada, horaSalida) => {
  if (!horaEntrada || !horaSalida) {
    return 0;
  }

  // Normalizar formato a HH:MM:SS
  const normalizarHora = (hora) => {
    const partes = hora.split(':');
    if (partes.length === 2) {
      return `${hora}:00`;
    }
    return hora;
  };

  const entradaNorm = normalizarHora(horaEntrada);
  const salidaNorm = normalizarHora(horaSalida);

  const entrada = new Date(`1970-01-01T${entradaNorm}`);
  const salida = new Date(`1970-01-01T${salidaNorm}`);

  let diferencia = salida - entrada;

  // Si la salida es menor a la entrada, es un turno nocturno
  if (diferencia < 0) {
    // Agregar 24 horas
    diferencia += 24 * 60 * 60 * 1000;
  }

  const horas = diferencia / (1000 * 60 * 60);

  // Validar rango razonable (0-24 horas)
  if (horas < 0 || horas > 24) {
    throw new Error("Las horas trabajadas deben estar entre 0 y 24 horas");
  }

  return Math.round(horas * 100) / 100; // Redondear a 2 decimales
};

/**
 * Sanitiza una cadena de texto eliminando caracteres peligrosos
 * @param {string} texto - Texto a sanitizar
 * @param {number} maxLength - Longitud máxima permitida
 * @returns {string|null} - Texto sanitizado
 */
const sanitizarTexto = (texto, maxLength = 500) => {
  if (!texto) return null;

  return texto
    .toString()
    .trim()
    .slice(0, maxLength)
    .replace(/[<>]/g, ''); // Eliminar < y > para prevenir XSS básico
};

/**
 * Valida que un valor esté dentro de un enum
 * @param {*} valor - Valor a validar
 * @param {Array} valoresPermitidos - Array de valores permitidos
 * @param {string} nombreCampo - Nombre del campo para mensajes de error
 * @returns {*} - Valor validado
 * @throws {Error} - Si el valor no está en el enum
 */
const validarEnum = (valor, valoresPermitidos, nombreCampo = 'Campo') => {
  if (!valoresPermitidos.includes(valor)) {
    throw new Error(
      `${nombreCampo} debe ser uno de: ${valoresPermitidos.join(', ')}`
    );
  }

  return valor;
};

/**
 * Obtiene la fecha actual en formato YYYY-MM-DD usando la hora local
 * (NO usa UTC, evita problemas de zona horaria)
 * @returns {string} - Fecha en formato YYYY-MM-DD
 */
const obtenerFechaLocal = () => {
  const ahora = new Date();
  const año = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};

module.exports = {
  validarPaginacion,
  validarFecha,
  validarRangoFechas,
  validarID,
  validarHora,
  calcularHorasTrabajadas,
  sanitizarTexto,
  validarEnum,
  obtenerFechaLocal
};
