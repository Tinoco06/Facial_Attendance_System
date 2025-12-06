const modeloLugarTrabajo = require("../models/lugaresTrabajo");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Listar todos los lugares de trabajo
exports.listar = async (req, res) => {
  try {
    const lugaresTrabajo = await modeloLugarTrabajo.findAll({
      where: {
        estado: "Activo", // Solo mostrar lugares activos
      },
      order: [["nombre", "ASC"]], // Ordenar alfab�ticamente
      include: [
        {
          model: require("../models/pais"),
          as: "pais",
          attributes: ["id", "nombre"],
        },
      ],
    });

    res.status(200).json({
      msg: "Lugares de trabajo obtenidos correctamente",
      data: lugaresTrabajo,
      total: lugaresTrabajo.length,
    });
  } catch (error) {
    console.error("Error al listar lugares de trabajo:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Crear un nuevo lugar de trabajo
exports.guardar = async (req, res) => {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    const ers = errores.errors.map((e) => ({
      campo: e.path,
      msj: e.msg,
    }));

    return res.status(400).json({
      msg: "Errores de validaci�n",
      errores: ers,
    });
  }

  try {
    const { nombre, direccion, pais_id } = req.body;

    // Verificar si ya existe un lugar de trabajo con ese nombre
    const lugarExistente = await modeloLugarTrabajo.findOne({
      where: { nombre: nombre.trim() },
    });

    if (lugarExistente) {
      return res.status(409).json({
        msg: "Ya existe un lugar de trabajo con ese nombre",
        errores: [{ campo: "nombre", msj: "Este nombre ya est� en uso" }],
      });
    }

    // Verificar si el pa�s existe
    const paisExistente = await require("../models/pais").findByPk(pais_id);
    if (!paisExistente) {
      return res.status(404).json({
        msg: "Pa�s no encontrado",
        errores: [{ campo: "pais_id", msj: "El pa�s especificado no existe" }],
      });
    }

    // Crear el nuevo lugar de trabajo
    const nuevoLugarTrabajo = await modeloLugarTrabajo.create({
      nombre: nombre.trim(),
      direccion: direccion?.trim() || null,
      pais_id: pais_id,
      estado: "Activo",
    });

    res.status(201).json({
      msg: "Lugar de trabajo creado exitosamente",
      data: nuevoLugarTrabajo,
    });
  } catch (error) {
    console.error("Error al crear lugar de trabajo:", error);

    // Manejo de errores espec�ficos de Sequelize
    if (error.name === "SequelizeValidationError") {
      const errores = error.errors.map((err) => ({
        campo: err.path,
        msj: err.message,
      }));
      return res.status(400).json({
        msg: "Errores de validaci�n del modelo",
        errores,
      });
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      const errores = error.errors.map((err) => ({
        campo: err.path,
        msj: `${err.path} debe ser �nico`,
      }));
      return res.status(409).json({
        msg: "Error de duplicaci�n",
        errores,
      });
    }

    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [
          { campo: "pais_id", msj: "El pa�s especificado no es v�lido" },
        ],
      });
    }

    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Modificar un lugar de trabajo existente
exports.modificar = async (req, res) => {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    const ers = errores.errors.map((e) => ({
      campo: e.path,
      msj: e.msg,
    }));

    return res.status(400).json({
      msg: "Errores de validaci�n",
      errores: ers,
    });
  }

  try {
    const { id } = req.params; // Usar params en lugar de query
    const { nombre, direccion, pais_id, estado } = req.body;

    // Validar que el ID sea un numero valido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID invalido",
        errores: [{ campo: "id", msj: "El ID debe ser un numero valido" }],
      });
    }

    // Buscar el lugar de trabajo por ID
    const lugarExistente = await modeloLugarTrabajo.findByPk(id);

    if (!lugarExistente) {
      return res.status(404).json({
        msg: "Lugar de trabajo no encontrado",
        errores: [
          { campo: "id", msj: "El lugar de trabajo con este ID no existe" },
        ],
      });
    }

    // Verificar si el nuevo nombre ya existe en otro lugar
    if (nombre && nombre.trim() !== lugarExistente.nombre) {
      const nombreDuplicado = await modeloLugarTrabajo.findOne({
        where: {
          nombre: nombre.trim(),
          id: { [Op.not]: id },
        },
      });

      if (nombreDuplicado) {
        return res.status(409).json({
          msg: "Nombre duplicado",
          errores: [
            {
              campo: "nombre",
              msj: "Este nombre ha sido asignado a otro lugar de trabajo",
            },
          ],
        });
      }
    }

    // Verificar si el pa�s existe (si se proporciona)
    if (pais_id && pais_id !== lugarExistente.pais_id) {
      const paisExistente = await require("../models/pais").findByPk(pais_id);
      if (!paisExistente) {
        return res.status(404).json({
          msg: "Pa�s no encontrado",
          errores: [
            { campo: "pais_id", msj: "El pa�s especificado no existe" },
          ],
        });
      }
    }

    // Actualizar el lugar de trabajo
    const [filasAfectadas] = await modeloLugarTrabajo.update(
      {
        nombre: nombre?.trim() || lugarExistente.nombre,
        direccion: direccion?.trim() || lugarExistente.direccion,
        pais_id: pais_id || lugarExistente.pais_id,
        estado: estado || lugarExistente.estado,
      },
      {
        where: { id: id },
      }
    );

    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el lugar de trabajo",
      });
    }

    // Obtener el lugar de trabajo actualizado
    const lugarActualizado = await modeloLugarTrabajo.findByPk(id);

    res.status(200).json({
      msg: "Lugar de trabajo actualizado exitosamente",
      data: lugarActualizado,
    });
  } catch (error) {
    console.error("Error al modificar lugar de trabajo:", error);

    if (error.name === "SequelizeValidationError") {
      const errores = error.errors.map((err) => ({
        campo: err.path,
        msj: err.message,
      }));
      return res.status(400).json({
        msg: "Errores de validaci�n del modelo",
        errores,
      });
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      const errores = error.errors.map((err) => ({
        campo: err.path,
        msj: `${err.path} debe ser �nico`,
      }));
      return res.status(409).json({
        msg: "Error de duplicaci�n",
        errores,
      });
    }

    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [
          { campo: "pais_id", msj: "El pa�s especificado no es v�lido" },
        ],
      });
    }

    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Eliminar (soft delete) un lugar de trabajo
exports.eliminar = async (req, res) => {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    const ers = errores.errors.map((e) => ({
      campo: e.path,
      msj: e.msg,
    }));

    return res.status(400).json({
      msg: "Errores de validaci�n",
      errores: ers,
    });
  }

  try {
    const { id } = req.params; // Usar params en lugar de query

    // Validar que el ID sea un n�mero v�lido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inv�lido",
        errores: [{ campo: "id", msj: "El ID debe ser un n�mero v�lido" }],
      });
    }

    // Buscar el lugar de trabajo por ID
    const lugar = await modeloLugarTrabajo.findByPk(id);

    if (!lugar) {
      return res.status(404).json({
        msg: "Lugar de trabajo no encontrado",
        errores: [
          { campo: "id", msj: "El lugar de trabajo con este ID no existe" },
        ],
      });
    }

    // Verificar si ya est� inactivo
    if (lugar.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El lugar de trabajo ya se encuentra inactivo",
      });
    }

    // Realizar soft delete
    const [filasAfectadas] = await modeloLugarTrabajo.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );

    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el lugar de trabajo",
      });
    }

    res.status(200).json({
      msg: "Lugar de trabajo eliminado exitosamente",
      data: { id: id, estado: "Inactivo" },
    });
  } catch (error) {
    console.error("Error al eliminar lugar de trabajo:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Obtener un lugar de trabajo por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inv�lido",
        errores: [{ campo: "id", msj: "El ID debe ser un n�mero v�lido" }],
      });
    }

    const lugar = await modeloLugarTrabajo.findByPk(id, {
      include: [
        {
          model: require("../models/pais"),
          as: "pais",
          attributes: ["id", "nombre"],
        },
      ],
    });

    if (!lugar) {
      return res.status(404).json({
        msg: "Lugar de trabajo no encontrado",
      });
    }

    res.status(200).json({
      msg: "Lugar de trabajo encontrado",
      data: lugar,
    });
  } catch (error) {
    console.error("Error al obtener lugar de trabajo:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
