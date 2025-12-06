//Rutas para el controlador de países
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorPais = require("../controllers/controladorPais");

// Importar middleware de autenticación
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarNombre, 
  validarIdParam, 
  validarEstado,
  validarZonaHoraria
} = require("../validations/validacionesComunes");

//Rutas de países

// POST - Crear un nuevo país (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarNombre('nombre'),
  validarZonaHoraria('zona_horaria')
], controladorPais.guardar);

// PUT - Modificar un país por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarNombre('nombre', true),
  validarZonaHoraria('zona_horaria', true),
  validarEstado(true)
], controladorPais.modificar);

// PATCH - Eliminar (soft delete) un país por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador'])], validarIdParam(), controladorPais.eliminar);

module.exports = ruta;