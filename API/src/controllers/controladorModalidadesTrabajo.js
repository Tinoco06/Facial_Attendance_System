const modeloModalidadTrabajo = require("../models/modalidadesTrabajo");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Listar todas las modalidades de trabajo
exports.listar = async (req, res) => {
  try {
    const modalidades = await modeloModalidadTrabajo.findAll({
      where: {
        estado: "Activo" // Solo mostrar modalidades activas
      },
      order: [["nombre", "ASC"]] // Ordenar alfabéticamente
    });
    
    res.status(200).json({
      msg: "Modalidades de trabajo obtenidas correctamente",
      data: modalidades,
      total: modalidades.length
    });
  } catch (error) {
    console.error("Error al listar modalidades de trabajo:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear una nueva modalidad de trabajo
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
    const { nombre, descripcion } = req.body;
    
    // Verificar si ya existe una modalidad con ese nombre
    const modalidadExistente = await modeloModalidadTrabajo.findOne({
      where: { nombre: nombre.trim() }
    });
    
    if (modalidadExistente) {
      return res.status(409).json({
        msg: "Ya existe una modalidad de trabajo con ese nombre",
        errores: [{ campo: "nombre", msj: "Este nombre ya está en uso" }]
      });
    }
    
    // Crear la nueva modalidad de trabajo
    const nuevaModalidad = await modeloModalidadTrabajo.create({
      nombre: nombre.trim(),
      descripcion: descripcion?.trim() || null,
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "Modalidad de trabajo creada exitosamente",
      data: nuevaModalidad
    });
    
  } catch (error) {
    console.error("Error al crear modalidad de trabajo:", error);
    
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

// Modificar una modalidad de trabajo existente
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
    const { id } = req.params; // Usar params en lugar de query
    const { nombre, descripcion, estado } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar la modalidad por ID
    const modalidadExistente = await modeloModalidadTrabajo.findByPk(id);
    
    if (!modalidadExistente) {
      return res.status(404).json({
        msg: "Modalidad de trabajo no encontrada",
        errores: [{ campo: "id", msj: "La modalidad de trabajo con este ID no existe" }]
      });
    }
    
    // Verificar si el nuevo nombre ya existe en otra modalidad
    if (nombre && nombre.trim() !== modalidadExistente.nombre) {
      const nombreDuplicado = await modeloModalidadTrabajo.findOne({
        where: {
          nombre: nombre.trim(),
          id: { [Op.not]: id }
        }
      });
      
      if (nombreDuplicado) {
        return res.status(409).json({
          msg: "Nombre duplicado",
          errores: [{ campo: "nombre", msj: "Este nombre ha sido asignado a otra modalidad de trabajo" }]
        });
      }
    }
    
    // Actualizar la modalidad de trabajo
    const [filasAfectadas] = await modeloModalidadTrabajo.update({
      nombre: nombre?.trim() || modalidadExistente.nombre,
      descripcion: descripcion?.trim() || modalidadExistente.descripcion,
      estado: estado || modalidadExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en la modalidad de trabajo"
      });
    }
    
    // Obtener la modalidad actualizada
    const modalidadActualizada = await modeloModalidadTrabajo.findByPk(id);
    
    res.status(200).json({
      msg: "Modalidad de trabajo actualizada exitosamente",
      data: modalidadActualizada
    });
    
  } catch (error) {
    console.error("Error al modificar modalidad de trabajo:", error);
    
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

// Eliminar (soft delete) una modalidad de trabajo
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
    
    // Buscar la modalidad por ID
    const modalidad = await modeloModalidadTrabajo.findByPk(id);
    
    if (!modalidad) {
      return res.status(404).json({
        msg: "Modalidad de trabajo no encontrada",
        errores: [{ campo: "id", msj: "La modalidad de trabajo con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactiva
    if (modalidad.estado === "Inactivo") {
      return res.status(400).json({
        msg: "La modalidad de trabajo ya se encuentra inactiva"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloModalidadTrabajo.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar la modalidad de trabajo"
      });
    }
    
    res.status(200).json({
      msg: "Modalidad de trabajo eliminada exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar modalidad de trabajo:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener una modalidad de trabajo por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const modalidad = await modeloModalidadTrabajo.findByPk(id);
    
    if (!modalidad) {
      return res.status(404).json({
        msg: "Modalidad de trabajo no encontrada"
      });
    }
    
    res.status(200).json({
      msg: "Modalidad de trabajo encontrada",
      data: modalidad
    });
    
  } catch (error) {
    console.error("Error al obtener modalidad de trabajo:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};