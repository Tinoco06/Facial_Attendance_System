//Rutas para el controlador de modalidades de trabajo
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorModalidadTrabajo = require("../controllers/controladorModalidadesTrabajo");

// Importar middleware de autenticación
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarNombre, 
  validarDescripcion,
  validarIdParam, 
  validarEstado
} = require("../validations/validacionesComunes");

//Rutas de modalidades de trabajo

// POST - Crear una nueva modalidad de trabajo (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarNombre('nombre'),
  validarDescripcion('descripcion', true)
], controladorModalidadTrabajo.guardar);

// PUT - Modificar una modalidad de trabajo por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarNombre('nombre', true),
  validarDescripcion('descripcion', true),
  validarEstado(true)
], controladorModalidadTrabajo.modificar);

// PATCH - Eliminar (soft delete) una modalidad de trabajo por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador']), validarIdParam()], controladorModalidadTrabajo.eliminar);

module.exports = ruta;