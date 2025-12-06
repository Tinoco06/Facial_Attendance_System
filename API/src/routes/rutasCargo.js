//Rutas para el controlador de cargos
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorCargo = require("../controllers/controladorCargo");

// Importar middleware de autenticación
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarNombre, 
  validarDescripcion,
  validarEnteroPositivo,
  validarIdParam, 
  validarEstado
} = require("../validations/validacionesComunes");

//Rutas de cargos

// POST - Crear un nuevo cargo (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarNombre('nombre'),
  validarDescripcion('descripcion', true),
  validarEnteroPositivo('departamento_id', 1)
], controladorCargo.guardar);

// PUT - Modificar un cargo por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarNombre('nombre', true),
  validarDescripcion('descripcion', true),
  validarEnteroPositivo('departamento_id', 1, 999999, true),
  validarEstado(true)
], controladorCargo.modificar);

// PATCH - Eliminar (soft delete) un cargo por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador']), validarIdParam()], controladorCargo.eliminar);

module.exports = ruta;