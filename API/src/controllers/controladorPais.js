const modeloPais = require("../models/pais");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Listar todos los países
exports.listar = async (req, res) => {
  try {
    const paises = await modeloPais.findAll({
      where: {
        estado: "Activo" // Solo mostrar países activos
      },
      order: [["nombre", "ASC"]] // Ordenar alfabéticamente
    });
    
    res.status(200).json({
      msg: "Países obtenidos correctamente",
      data: paises,
      total: paises.length
    });
  } catch (error) {
    console.error("Error al listar países:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo país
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
    const { nombre, zona_horaria } = req.body;
    
    // Verificar si ya existe un país con ese nombre
    const paisExistente = await modeloPais.findOne({
      where: { nombre: nombre.trim() }
    });
    
    if (paisExistente) {
      return res.status(409).json({
        msg: "Ya existe un país con ese nombre",
        errores: [{ campo: "nombre", msj: "Este nombre ya está en uso" }]
      });
    }
    
    // Crear el nuevo país
    const nuevoPais = await modeloPais.create({
      nombre: nombre.trim(),
      zona_horaria: zona_horaria.trim(),
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "País creado exitosamente",
      data: nuevoPais
    });
    
  } catch (error) {
    console.error("Error al crear país:", error);
    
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

// Modificar un país existente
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
    const { nombre, zona_horaria, estado } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el país por ID
    const paisExistente = await modeloPais.findByPk(id);
    
    if (!paisExistente) {
      return res.status(404).json({
        msg: "País no encontrado",
        errores: [{ campo: "id", msj: "El país con este ID no existe" }]
      });
    }
    
    // Verificar si el nuevo nombre ya existe en otro país
    if (nombre && nombre.trim() !== paisExistente.nombre) {
      const nombreDuplicado = await modeloPais.findOne({
        where: {
          nombre: nombre.trim(),
          id: { [Op.not]: id }
        }
      });
      
      if (nombreDuplicado) {
        return res.status(409).json({
          msg: "Nombre duplicado",
          errores: [{ campo: "nombre", msj: "Este nombre ha sido asignado a otro país" }]
        });
      }
    }
    
    // Actualizar el país
    const [filasAfectadas] = await modeloPais.update({
      nombre: nombre?.trim() || paisExistente.nombre,
      zona_horaria: zona_horaria?.trim() || paisExistente.zona_horaria,
      estado: estado || paisExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el país"
      });
    }
    
    // Obtener el país actualizado
    const paisActualizado = await modeloPais.findByPk(id);
    
    res.status(200).json({
      msg: "País actualizado exitosamente",
      data: paisActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar país:", error);
    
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

// Eliminar (soft delete) un país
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
    
    // Buscar el país por ID
    const pais = await modeloPais.findByPk(id);
    
    if (!pais) {
      return res.status(404).json({
        msg: "País no encontrado",
        errores: [{ campo: "id", msj: "El país con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (pais.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El país ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloPais.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el país"
      });
    }
    
    res.status(200).json({
      msg: "País eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar país:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un país por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const pais = await modeloPais.findByPk(id);
    
    if (!pais) {
      return res.status(404).json({
        msg: "País no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "País encontrado",
      data: pais
    });
    
  } catch (error) {
    console.error("Error al obtener país:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener lugares de trabajo por país ID
exports.obtenerLugaresTrabajo = async (req, res) => {
  try {
    const { id } = req.params;

    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID de país inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }

    // Verificar que el país existe
    const pais = await modeloPais.findByPk(id);
    if (!pais) {
      return res.status(404).json({
        msg: "País no encontrado",
        errores: [{ campo: "id", msj: "El país con este ID no existe" }]
      });
    }

    // Verificar que el país esté activo
    if (pais.estado !== "Activo") {
      return res.status(400).json({
        msg: "El país no está activo",
        errores: [{ campo: "estado", msj: "Solo se pueden obtener lugares de trabajo de países activos" }]
      });
    }

    // Obtener lugares de trabajo del país
    const modeloLugarTrabajo = require("../models/lugaresTrabajo");
    const lugaresTrabajo = await modeloLugarTrabajo.findAll({
      where: {
        pais_id: id,
        estado: "Activo" // Solo lugares activos
      },
      order: [["nombre", "ASC"]] // Ordenar alfabéticamente
    });

    res.status(200).json({
      msg: `Lugares de trabajo de ${pais.nombre} obtenidos correctamente`,
      data: lugaresTrabajo,
      total: lugaresTrabajo.length,
      pais: {
        id: pais.id,
        nombre: pais.nombre
      }
    });

  } catch (error) {
    console.error("Error al obtener lugares de trabajo por país:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};