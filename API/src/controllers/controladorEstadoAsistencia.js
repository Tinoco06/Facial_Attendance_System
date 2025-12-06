const modeloEstadoAsistencia = require("../models/estadoAsistencia");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Listar todos los estados de asistencia
exports.listar = async (req, res) => {
  try {
    const estados = await modeloEstadoAsistencia.findAll({
      where: {
        estado: "Activo" // Solo mostrar estados activos
      },
      order: [["nombre", "ASC"]] // Ordenar alfabéticamente
    });
    
    res.status(200).json({
      msg: "Estados de asistencia obtenidos correctamente",
      data: estados,
      total: estados.length
    });
  } catch (error) {
    console.error("Error al listar estados de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo estado de asistencia
exports.guardar = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { nombre } = req.body;
    
    // Verificar si ya existe un estado con ese nombre
    const estadoExistente = await modeloEstadoAsistencia.findOne({
      where: { nombre: nombre.trim() }
    });
    
    if (estadoExistente) {
      return res.status(409).json({
        msg: "Ya existe un estado de asistencia con ese nombre",
        errores: [{ campo: "nombre", msj: "Este nombre ya está en uso" }]
      });
    }
    
    // Crear el nuevo estado de asistencia
    const nuevoEstado = await modeloEstadoAsistencia.create({
      nombre: nombre.trim(),
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "Estado de asistencia creado exitosamente",
      data: nuevoEstado
    });
    
  } catch (error) {
    console.error("Error al crear estado de asistencia:", error);
    
    // Manejo de errores específicos de Sequelize
    if (error.name === 'SequelizeValidationError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: err.message
      }));
      return res.status(400).json({
        msg: "Errores de validación del modelo",
        errores
      });
    }
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: `${err.path} debe ser único`
      }));
      return res.status(409).json({
        msg: "Error de duplicación",
        errores
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Modificar un estado de asistencia existente
exports.modificar = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { id } = req.params;
    const { nombre } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el estado por ID
    const estadoExistente = await modeloEstadoAsistencia.findByPk(id);
    
    if (!estadoExistente) {
      return res.status(404).json({
        msg: "Estado de asistencia no encontrado",
        errores: [{ campo: "id", msj: "El estado de asistencia con este ID no existe" }]
      });
    }
    
    // Verificar si el nuevo nombre ya existe en otro estado
    if (nombre && nombre.trim() !== estadoExistente.nombre) {
      const nombreDuplicado = await modeloEstadoAsistencia.findOne({
        where: {
          nombre: nombre.trim(),
          id: { [Op.not]: id }
        }
      });
      
      if (nombreDuplicado) {
        return res.status(409).json({
          msg: "Nombre duplicado",
          errores: [{ campo: "nombre", msj: "Este nombre ha sido asignado a otro estado de asistencia" }]
        });
      }
    }
    
    // Actualizar el estado de asistencia
    const [filasAfectadas] = await modeloEstadoAsistencia.update({
      nombre: nombre?.trim() || estadoExistente.nombre,
      estado: req.body.estado || estadoExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el estado de asistencia"
      });
    }
    
    // Obtener el estado actualizado
    const estadoActualizado = await modeloEstadoAsistencia.findByPk(id);
    
    res.status(200).json({
      msg: "Estado de asistencia actualizado exitosamente",
      data: estadoActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar estado de asistencia:", error);
    
    if (error.name === 'SequelizeValidationError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: err.message
      }));
      return res.status(400).json({
        msg: "Errores de validación del modelo",
        errores
      });
    }
    
    if (error.name === 'SequelizeUniqueConstraintError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: `${err.path} debe ser único`
      }));
      return res.status(409).json({
        msg: "Error de duplicación",
        errores
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Eliminar (soft delete) un estado de asistencia
exports.eliminar = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { id } = req.params; // Usar params en lugar de query
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el estado por ID
    const estado = await modeloEstadoAsistencia.findByPk(id);
    
    if (!estado) {
      return res.status(404).json({
        msg: "Estado de asistencia no encontrado",
        errores: [{ campo: "id", msj: "El estado de asistencia con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (estado.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El estado de asistencia ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloEstadoAsistencia.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el estado de asistencia"
      });
    }
    
    res.status(200).json({
      msg: "Estado de asistencia eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar estado de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un estado de asistencia por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const estado = await modeloEstadoAsistencia.findByPk(id);
    
    if (!estado) {
      return res.status(404).json({
        msg: "Estado de asistencia no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "Estado de asistencia encontrado",
      data: estado
    });
    
  } catch (error) {
    console.error("Error al obtener estado de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};