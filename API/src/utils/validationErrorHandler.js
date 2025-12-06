/**
 * Manejador centralizado de errores de validación
 * Estandariza el formato de respuestas de error en toda la aplicación
 */

const { validationResult } = require('express-validator');

/**
 * Maneja errores de validación de express-validator
 * @param {Object} req - Request de Express
 * @param {Object} res - Response de Express
 * @returns {boolean} - true si hay errores, false si no hay
 */
const handleValidationErrors = (req, res) => {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));

    res.status(400).json({
      msg: "Errores de validación",
      errores: ers
    });

    return true; // Hay errores
  }

  return false; // No hay errores
};

/**
 * Envía una respuesta de error de validación personalizada
 * @param {Object} res - Response de Express
 * @param {string} mensaje - Mensaje principal
 * @param {Array} errores - Array de objetos { campo, msj }
 * @param {number} statusCode - Código de estado HTTP (default: 400)
 */
const enviarErrorValidacion = (res, mensaje, errores = [], statusCode = 400) => {
  res.status(statusCode).json({
    msg: mensaje,
    errores: Array.isArray(errores) ? errores : [errores]
  });
};

/**
 * Envía una respuesta de error genérico del servidor
 * @param {Object} res - Response de Express
 * @param {Error} error - Objeto de error
 * @param {string} mensaje - Mensaje personalizado (opcional)
 */
const enviarErrorServidor = (res, error, mensaje = "Error interno del servidor") => {
  console.error("Error del servidor:", error);

  res.status(500).json({
    msg: mensaje,
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
};

/**
 * Envía una respuesta de recurso no encontrado
 * @param {Object} res - Response de Express
 * @param {string} recurso - Nombre del recurso no encontrado
 */
const enviarNoEncontrado = (res, recurso = "Recurso") => {
  res.status(404).json({
    msg: `${recurso} no encontrado`
  });
};

/**
 * Envía una respuesta de conflicto (409)
 * @param {Object} res - Response de Express
 * @param {string} mensaje - Mensaje de conflicto
 * @param {Array} errores - Errores específicos (opcional)
 */
const enviarConflicto = (res, mensaje, errores = []) => {
  res.status(409).json({
    msg: mensaje,
    errores: errores.length > 0 ? errores : undefined
  });
};

/**
 * Envía una respuesta exitosa estandarizada
 * @param {Object} res - Response de Express
 * @param {string} mensaje - Mensaje de éxito
 * @param {*} data - Datos a enviar
 * @param {number} statusCode - Código de estado (default: 200)
 * @param {Object} extra - Campos adicionales (pagination, total, etc.)
 */
const enviarExito = (res, mensaje, data = null, statusCode = 200, extra = {}) => {
  const respuesta = {
    msg: mensaje,
    ...(data !== null && { data }),
    ...extra
  };

  res.status(statusCode).json(respuesta);
};

module.exports = {
  handleValidationErrors,
  enviarErrorValidacion,
  enviarErrorServidor,
  enviarNoEncontrado,
  enviarConflicto,
  enviarExito
};
