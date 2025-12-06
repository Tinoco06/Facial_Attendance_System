const modeloCargo = require("../models/cargo");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Listar todos los cargos
exports.listar = async (req, res) => {
  try {
    const cargos = await modeloCargo.findAll({
      where: {
        estado: "Activo" // Solo mostrar cargos activos
      },
      include: [{
        association: 'departamento',
        attributes: ['id', 'nombre']
      }],
      order: [["nombre", "ASC"]] // Ordenar alfabéticamente
    });
    
    res.status(200).json({
      msg: "Cargos obtenidos correctamente",
      data: cargos,
      total: cargos.length
    });
  } catch (error) {
    console.error("Error al listar cargos:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo cargo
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
    const { nombre, descripcion, departamento_id } = req.body;
    
    // Verificar si ya existe un cargo con ese nombre
    const cargoExistente = await modeloCargo.findOne({
      where: { nombre: nombre.trim() }
    });
    
    if (cargoExistente) {
      return res.status(409).json({
        msg: "Ya existe un cargo con ese nombre",
        errores: [{ campo: "nombre", msj: "Este nombre ya está en uso" }]
      });
    }
    
    // Crear el nuevo cargo
    const nuevoCargo = await modeloCargo.create({
      nombre: nombre.trim(),
      descripcion: descripcion?.trim() || null,
      departamento_id: parseInt(departamento_id),
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "Cargo creado exitosamente",
      data: nuevoCargo
    });
    
  } catch (error) {
    console.error("Error al crear cargo:", error);
    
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
    
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [{ campo: "departamento_id", msj: "El departamento especificado no existe" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Modificar un cargo existente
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
    const { nombre, descripcion, departamento_id, estado } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el cargo por ID
    const cargoExistente = await modeloCargo.findByPk(id);
    
    if (!cargoExistente) {
      return res.status(404).json({
        msg: "Cargo no encontrado",
        errores: [{ campo: "id", msj: "El cargo con este ID no existe" }]
      });
    }
    
    // Verificar si el nuevo nombre ya existe en otro cargo
    if (nombre && nombre.trim() !== cargoExistente.nombre) {
      const nombreDuplicado = await modeloCargo.findOne({
        where: {
          nombre: nombre.trim(),
          id: { [Op.not]: id }
        }
      });
      
      if (nombreDuplicado) {
        return res.status(409).json({
          msg: "Nombre duplicado",
          errores: [{ campo: "nombre", msj: "Este nombre ha sido asignado a otro cargo" }]
        });
      }
    }
    
    // Actualizar el cargo
    const [filasAfectadas] = await modeloCargo.update({
      nombre: nombre?.trim() || cargoExistente.nombre,
      descripcion: descripcion?.trim() || cargoExistente.descripcion,
      departamento_id: departamento_id !== undefined ? parseInt(departamento_id) : cargoExistente.departamento_id,
      estado: estado || cargoExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el cargo"
      });
    }
    
    // Obtener el cargo actualizado
    const cargoActualizado = await modeloCargo.findByPk(id);
    
    res.status(200).json({
      msg: "Cargo actualizado exitosamente",
      data: cargoActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar cargo:", error);
    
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
    
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [{ campo: "departamento_id", msj: "El departamento especificado no existe" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Eliminar (soft delete) un cargo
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
    const { id } = req.params;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el cargo por ID
    const cargo = await modeloCargo.findByPk(id);
    
    if (!cargo) {
      return res.status(404).json({
        msg: "Cargo no encontrado",
        errores: [{ campo: "id", msj: "El cargo con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (cargo.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El cargo ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloCargo.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el cargo"
      });
    }
    
    res.status(200).json({
      msg: "Cargo eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar cargo:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un cargo por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const cargo = await modeloCargo.findByPk(id, {
      include: [{
        association: 'departamento',
        attributes: ['id', 'nombre']
      }]
    });
    
    if (!cargo) {
      return res.status(404).json({
        msg: "Cargo no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "Cargo encontrado",
      data: cargo
    });
    
  } catch (error) {
    console.error("Error al obtener cargo:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};