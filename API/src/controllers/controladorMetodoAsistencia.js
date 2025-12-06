const modeloMetodoAsistencia = require("../models/metodoAsistencia");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Listar todos los métodos de asistencia
exports.listar = async (req, res) => {
  try {
    const metodos = await modeloMetodoAsistencia.findAll({
      where: {
        estado: "Activo" // Solo mostrar métodos activos
      },
      order: [["nombre", "ASC"]] // Ordenar alfabéticamente
    });
    
    res.status(200).json({
      msg: "Métodos de asistencia obtenidos correctamente",
      data: metodos,
      total: metodos.length
    });
  } catch (error) {
    console.error("Error al listar métodos de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo método de asistencia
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
    
    // Verificar si ya existe un método con ese nombre
    const metodoExistente = await modeloMetodoAsistencia.findOne({
      where: { nombre: nombre.trim() }
    });
    
    if (metodoExistente) {
      return res.status(409).json({
        msg: "Ya existe un método de asistencia con ese nombre",
        errores: [{ campo: "nombre", msj: "Este nombre ya está en uso" }]
      });
    }
    
    // Crear el nuevo método de asistencia
    const nuevoMetodo = await modeloMetodoAsistencia.create({
      nombre: nombre.trim(),
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "Método de asistencia creado exitosamente",
      data: nuevoMetodo
    });
    
  } catch (error) {
    console.error("Error al crear método de asistencia:", error);
    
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

// Modificar un método de asistencia existente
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
    
    // Buscar el método por ID
    const metodoExistente = await modeloMetodoAsistencia.findByPk(id);
    
    if (!metodoExistente) {
      return res.status(404).json({
        msg: "Método de asistencia no encontrado",
        errores: [{ campo: "id", msj: "El método de asistencia con este ID no existe" }]
      });
    }
    
    // Verificar si el nuevo nombre ya existe en otro método
    if (nombre && nombre.trim() !== metodoExistente.nombre) {
      const nombreDuplicado = await modeloMetodoAsistencia.findOne({
        where: {
          nombre: nombre.trim(),
          id: { [Op.not]: id }
        }
      });
      
      if (nombreDuplicado) {
        return res.status(409).json({
          msg: "Nombre duplicado",
          errores: [{ campo: "nombre", msj: "Este nombre ha sido asignado a otro método de asistencia" }]
        });
      }
    }
    
    // Actualizar el método de asistencia
    const [filasAfectadas] = await modeloMetodoAsistencia.update({
      nombre: nombre?.trim() || metodoExistente.nombre,
      estado: req.body.estado || metodoExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el método de asistencia"
      });
    }
    
    // Obtener el método actualizado
    const metodoActualizado = await modeloMetodoAsistencia.findByPk(id);
    
    res.status(200).json({
      msg: "Método de asistencia actualizado exitosamente",
      data: metodoActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar método de asistencia:", error);
    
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

// Eliminar (soft delete) un método de asistencia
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
    
    // Buscar el método por ID
    const metodo = await modeloMetodoAsistencia.findByPk(id);
    
    if (!metodo) {
      return res.status(404).json({
        msg: "Método de asistencia no encontrado",
        errores: [{ campo: "id", msj: "El método de asistencia con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (metodo.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El método de asistencia ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloMetodoAsistencia.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el método de asistencia"
      });
    }
    
    res.status(200).json({
      msg: "Método de asistencia eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar método de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un método de asistencia por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const metodo = await modeloMetodoAsistencia.findByPk(id);
    
    if (!metodo) {
      return res.status(404).json({
        msg: "Método de asistencia no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "Método de asistencia encontrado",
      data: metodo
    });
    
  } catch (error) {
    console.error("Error al obtener método de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};