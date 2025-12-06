//Aquí estarán contenidas todas las rutas de departamentos
const { Router } = require("express");
const ruta = Router(); //Instanciamos el enrutador a la variable ruta

//Definimos una variable de controlador
const controladorDepartamento = require("../controllers/controladorDepartamento");

// Importar middleware de autenticación
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones
const {
  validacionesCrearDepartamento,
  validacionesModificarDepartamento,
  validacionesEliminarDepartamento,
  validacionesObtenerPorId
} = require("../validations/departamentoValidations");

//Rutas de departamentos

// POST - Crear un nuevo departamento (requiere admin)
ruta.post("/", [verificarToken, verificarRol(['Administrador'])], validacionesCrearDepartamento, controladorDepartamento.guardar);

// PUT - Modificar un departamento por ID (requiere admin)
ruta.put("/:id", [verificarToken, verificarRol(['Administrador'])], validacionesModificarDepartamento, controladorDepartamento.modificar);

// PATCH - Eliminar (soft delete) un departamento por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador'])], validacionesEliminarDepartamento, controladorDepartamento.eliminar);

module.exports = ruta;
