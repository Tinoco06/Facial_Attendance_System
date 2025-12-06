//Rutas para el controlador de métodos de asistencia
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorMetodoAsistencia = require("../controllers/controladorMetodoAsistencia");

// Importar middleware de autenticación
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarIdParam, 
  validarEstado
} = require("../validations/validacionesComunes");

// Validación específica para nombre de método de asistencia
const { body } = require('express-validator');
const validarNombreMetodoAsistencia = (esOpcional = false) => {
  const validacion = body('nombre')
    .isIn(['facial', 'manual', 'pin'])
    .withMessage('El nombre debe ser: facial, manual o pin');
  
  return esOpcional ? validacion.optional() : validacion;
};

//Rutas de métodos de asistencia

// POST - Crear un nuevo método de asistencia (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarNombreMetodoAsistencia()
], controladorMetodoAsistencia.guardar);

// PUT - Modificar un método de asistencia por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarNombreMetodoAsistencia(true),
  validarEstado(true)
], controladorMetodoAsistencia.modificar);

// PATCH - Eliminar (soft delete) un método de asistencia por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador']), validarIdParam()], controladorMetodoAsistencia.eliminar);

module.exports = ruta;