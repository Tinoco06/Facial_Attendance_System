//Rutas para el controlador de empleados
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorEmpleado = require("../controllers/controladorEmpleado");
const { verificarToken, verificarRol } = require("../middleware/auth");

// Importar validaciones comunes
const { 
  validarNombre, 
  validarTelefono,
  validarEnteroPositivo,
  validarIdParam, 
  validarEstado,
  validarHora,
  validarEmail,
  validarPassword
} = require("../validations/validacionesComunes");


//Rutas de empleados

// POST - Crear empleado durante registro (SIN autenticación)
ruta.post("/registro", [
  validarEnteroPositivo('usuario_id', 1),
  validarNombre('nombres'),
  validarNombre('apellidos'),
  validarTelefono('telefono', true),
  validarEnteroPositivo('cargo_id', 1),
  validarEnteroPositivo('modalidad_trabajo_id', 1),
  validarEnteroPositivo('lugar_trabajo_id', 1)
], controladorEmpleado.guardar);

// GET - Listar todos los empleados (requiere autenticación)
ruta.get("/", [verificarToken], controladorEmpleado.listar);

// GET - Obtener mi perfil (empleado actual)
ruta.get("/mi-perfil", [verificarToken], controladorEmpleado.obtenerMiPerfil);

// PUT - Actualizar mi perfil (empleado actual - campos limitados)
ruta.put("/mi-perfil", [
  verificarToken,
  validarNombre('nombres', true),
  validarNombre('apellidos', true),
  validarTelefono('telefono', true)
], controladorEmpleado.actualizarMiPerfil);


// POST - Crear un nuevo empleado (requiere admin)
ruta.post("/", [
  verificarToken,
  verificarRol(['Administrador']),
  validarEnteroPositivo('usuario_id', 1),
  validarNombre('nombres'),
  validarNombre('apellidos'),
  validarTelefono('telefono', true),
  validarEnteroPositivo('cargo_id', 1),
  validarEnteroPositivo('modalidad_trabajo_id', 1),
  validarEnteroPositivo('lugar_trabajo_id', 1)
], controladorEmpleado.guardar);

// PUT - Modificar un empleado por ID (requiere admin)
ruta.put("/:id", [
  verificarToken,
  verificarRol(['Administrador']),
  validarIdParam(),
  validarEnteroPositivo('usuario_id', 1, 999999, true),
  validarNombre('nombres', true),
  validarNombre('apellidos', true),
  validarTelefono('telefono', true),
  validarEnteroPositivo('departamento_id', 1, 999999, true),
  validarEnteroPositivo('pais_id', 1, 999999, true),
  validarEnteroPositivo('cargo_id', 1, 999999, true),
  validarEnteroPositivo('modalidad_trabajo_id', 1, 999999, true),
  validarEnteroPositivo('lugar_trabajo_id', 1, 999999, true),
  validarEstado(true)
], controladorEmpleado.modificar);

// PATCH - Eliminar (soft delete) un empleado por ID (requiere admin)
ruta.patch("/:id", [verificarToken, verificarRol(['Administrador']), validarIdParam()], controladorEmpleado.eliminar);

// POST - Crear usuario y empleado en una sola transacción (requiere admin)
ruta.post("/crear-completo", [
  verificarToken, 
  verificarRol(['Administrador']),
  // Validaciones para usuario
  validarEmail('correo'),
  validarPassword('password'),
  // Validaciones para empleado
  validarNombre('nombres'),
  validarNombre('apellidos'),
  validarTelefono('telefono', true),
  validarEnteroPositivo('departamento_id', 1),
  validarEnteroPositivo('pais_id', 1),
  validarEnteroPositivo('cargo_id', 1),
  validarEnteroPositivo('modalidad_trabajo_id', 1),
  validarEnteroPositivo('lugar_trabajo_id', 1)
], controladorEmpleado.crearUsuarioYEmpleado);

module.exports = ruta;