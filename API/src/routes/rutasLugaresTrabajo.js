//Rutas para el controlador de lugares de trabajo
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorLugaresTrabajo = require("../controllers/controladorLugaresDeTrabajo");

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

//Rutas de lugares de trabajo

// POST - Crear un nuevo lugar de trabajo (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarNombre('nombre'),
  validarDescripcion('direccion', true),
  validarEnteroPositivo('pais_id', 1)
], controladorLugaresTrabajo.guardar);

// PUT - Modificar un lugar de trabajo por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarNombre('nombre', true),
  validarDescripcion('direccion', true),
  validarEnteroPositivo('pais_id', 1, 999999, true),
  validarEstado(true)
], controladorLugaresTrabajo.modificar);

// PATCH - Eliminar (soft delete) un lugar de trabajo por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador']), validarIdParam()], controladorLugaresTrabajo.eliminar);

module.exports = ruta;