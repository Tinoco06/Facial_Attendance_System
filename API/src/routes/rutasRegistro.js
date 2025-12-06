const { Router } = require("express");
const ruta = Router();

const controladorRegistro = require("../controllers/controladorRegistro");

// Endpoint único para obtener todos los datos necesarios para el registro
// Sin autenticación para permitir el registro de nuevos usuarios
ruta.get("/datos", controladorRegistro.obtenerDatosRegistro);

module.exports = ruta;