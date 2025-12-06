//Rutas para el controlador de registros de asistencia
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorRegistrosAsistencia = require("../controllers/controladorRegistrosAsistencia");
const { verificarToken } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarEnteroPositivo,
  validarIdParam, 
  validarEstado
} = require("../validations/validacionesComunes");

// Validaciones específicas para registros de asistencia
const { body } = require('express-validator');

const validarFecha = (esOpcional = false) => {
  const validacion = body('fecha')
    .isDate()
    .withMessage('La fecha debe tener un formato válido (YYYY-MM-DD)')
    .custom((value) => {
      const fecha = new Date(value);
      const hoy = new Date();
      hoy.setHours(23, 59, 59, 999); // Permitir fecha de hoy
      
      if (fecha > hoy) {
        throw new Error('La fecha no puede ser futura');
      }
      return true;
    });
  
  return esOpcional ? validacion.optional() : validacion;
};

const validarHoraAsistencia = (campo, esOpcional = true) => {
  const validacion = body(campo)
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
    .withMessage(`${campo} debe tener formato HH:MM:SS (ejemplo: 08:30:00)`);
  
  return esOpcional ? validacion.optional() : validacion;
};

const validarHorasTrabajadas = (esOpcional = true) => {
  const validacion = body('horas_trabajadas')
    .isFloat({ min: 0, max: 24 })
    .withMessage('Las horas trabajadas deben ser un número entre 0 y 24')
    .toFloat();
  
  return esOpcional ? validacion.optional() : validacion;
};

const validarObservaciones = (esOpcional = true) => {
  const validacion = body('observaciones')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Las observaciones no pueden exceder 1000 caracteres')
    .custom((value) => {
      if (value && !value.replace(/\s/g, '')) {
        throw new Error('Las observaciones no pueden contener solo espacios');
      }
      return true;
    });
  
  return esOpcional ? validacion.optional() : validacion;
};

//Rutas de registros de asistencia

// GET - Obtener mis registros de asistencia (usuario autenticado)
ruta.get("/mis-registros", [verificarToken], controladorRegistrosAsistencia.misRegistros);

// GET - Obtener estadísticas del empleado (usuario autenticado)
ruta.get("/estadisticas", [verificarToken], controladorRegistrosAsistencia.obtenerEstadisticasEmpleado);

module.exports = ruta;