const { 
  validarNombre,
  validarDescripcion,
  validarHora,
  validarEnteroPositivo,
  validarBooleano,
  validarEstado,
  validarIdParam
} = require('./validacionesComunes');

// Validaciones para crear departamento
const validacionesCrearDepartamento = [
  validarNombre('nombre', false), // obligatorio
  validarDescripcion('descripcion', true), // opcional
  validarHora('hora_entrada', true), // opcional
  validarHora('hora_salida', true), // opcional
  validarEnteroPositivo('tolerancia_minutos', 0, 120, true), // opcional
  validarBooleano('es_horario_flexible', true), // opcional, default false
];

// Validaciones para modificar departamento
const validacionesModificarDepartamento = [
  validarIdParam(), // ID en parámetros
  validarNombre('nombre', true), // opcional en modificación
  validarDescripcion('descripcion', true), // opcional
  validarHora('hora_entrada', true), // opcional en modificación
  validarHora('hora_salida', true), // opcional en modificación
  validarEnteroPositivo('tolerancia_minutos', 0, 120, true), // opcional
  validarBooleano('es_horario_flexible', true), // opcional
  validarEstado(true), // opcional
];

// Validaciones para eliminar departamento
const validacionesEliminarDepartamento = [
  validarIdParam(), // Solo validar el ID
];

// Validaciones para obtener por ID
const validacionesObtenerPorId = [
  validarIdParam(),
];

module.exports = {
  validacionesCrearDepartamento,
  validacionesModificarDepartamento,
  validacionesEliminarDepartamento,
  validacionesObtenerPorId
};