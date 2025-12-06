//Rutas para el controlador de estados de asistencia
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorEstadoAsistencia = require("../controllers/controladorEstadoAsistencia");

// Importar middleware de autenticación
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarIdParam, 
  validarEstado
} = require("../validations/validacionesComunes");

// Validación específica para nombre de estado de asistencia
const { body } = require('express-validator');
const validarNombreEstadoAsistencia = (esOpcional = false) => {
  const validacion = body('nombre')
    .isIn(['normal', 'tardanza', 'salida_temprana', 'horas_extra', 'falta'])
    .withMessage('El nombre debe ser: normal, tardanza, salida_temprana, horas_extra o falta');
  
  return esOpcional ? validacion.optional() : validacion;
};

//Rutas de estados de asistencia

// POST - Crear un nuevo estado de asistencia (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarNombreEstadoAsistencia()
], controladorEstadoAsistencia.guardar);

// PUT - Modificar un estado de asistencia por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarNombreEstadoAsistencia(true),
  validarEstado(true)
], controladorEstadoAsistencia.modificar);

// PATCH - Eliminar (soft delete) un estado de asistencia por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador']), validarIdParam()], controladorEstadoAsistencia.eliminar);

module.exports = ruta;