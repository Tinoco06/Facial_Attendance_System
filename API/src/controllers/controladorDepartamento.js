const modeloDepto = require("../models/departamento");
const { Op } = require("sequelize");
const { sanitizarTexto, validarID } = require("../utils/validationHelpers");
const { handleValidationErrors, enviarNoEncontrado, enviarExito, enviarErrorServidor, enviarConflicto } = require("../utils/validationErrorHandler");

// Listar todos los departamentos
exports.listar = async (req, res) => {
  try {
    const departamentos = await modeloDepto.findAll({
      where: { estado: "Activo" },
      order: [["nombre", "ASC"]]
    });

    enviarExito(res, "Departamentos obtenidos correctamente", departamentos, 200, { total: departamentos.length });
  } catch (error) {
    enviarErrorServidor(res, error, "Error al listar departamentos");
  }
};

// Crear un nuevo departamento
exports.guardar = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { nombre, descripcion, hora_entrada, hora_salida, tolerancia_minutos, es_horario_flexible } = req.body;

    // Verificar si ya existe un departamento con ese nombre
    const departamentoExistente = await modeloDepto.findOne({
      where: { nombre: nombre.trim() }
    });

    if (departamentoExistente) {
      return enviarConflicto(res, "Ya existe un departamento con ese nombre", [
        { campo: "nombre", msj: "Este nombre ya está en uso" }
      ]);
    }

    const nuevoDepartamento = await modeloDepto.create({
      nombre: nombre.trim(),
      descripcion: sanitizarTexto(descripcion),
      hora_entrada: hora_entrada || "08:00",
      hora_salida: hora_salida || "17:00",
      tolerancia_minutos: parseInt(tolerancia_minutos) || 15,
      es_horario_flexible: Boolean(es_horario_flexible) || false,
      estado: "Activo"
    });

    enviarExito(res, "Departamento creado exitosamente", nuevoDepartamento, 201);
  } catch (error) {
    if (error.name === "SequelizeValidationError") {
      const errores = error.errors.map((err) => ({
        campo: err.path,
        msj: err.message
      }));
      return res.status(400).json({
        msg: "Errores de validación del modelo",
        errores
      });
    }

    enviarErrorServidor(res, error, "Error al crear departamento");
  }
};

// Modificar un departamento existente
exports.modificar = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { id } = req.params;
    const { nombre, descripcion, hora_entrada, hora_salida, tolerancia_minutos, es_horario_flexible, estado } = req.body;

    const idNum = validarID(id, 'ID de departamento');
    const departamentoExistente = await modeloDepto.findByPk(idNum);

    if (!departamentoExistente) {
      return enviarNoEncontrado(res, "Departamento");
    }

    // Verificar nombre duplicado
    if (nombre && nombre.trim() !== departamentoExistente.nombre) {
      const nombreDuplicado = await modeloDepto.findOne({
        where: { nombre: nombre.trim(), id: { [Op.not]: idNum } }
      });

      if (nombreDuplicado) {
        return enviarConflicto(res, "Nombre duplicado", [
          { campo: "nombre", msj: "Este nombre ha sido asignado a otro departamento" }
        ]);
      }
    }

    await modeloDepto.update(
      {
        nombre: nombre?.trim() || departamentoExistente.nombre,
        descripcion: sanitizarTexto(descripcion) || departamentoExistente.descripcion,
        hora_entrada: hora_entrada || departamentoExistente.hora_entrada,
        hora_salida: hora_salida || departamentoExistente.hora_salida,
        tolerancia_minutos: tolerancia_minutos !== undefined ? parseInt(tolerancia_minutos) : departamentoExistente.tolerancia_minutos,
        es_horario_flexible: es_horario_flexible !== undefined ? Boolean(es_horario_flexible) : departamentoExistente.es_horario_flexible,
        estado: estado || departamentoExistente.estado
      },
      { where: { id: idNum } }
    );

    const departamentoActualizado = await modeloDepto.findByPk(idNum);
    enviarExito(res, "Departamento actualizado exitosamente", departamentoActualizado);
  } catch (error) {
    if (error.message && error.message.includes('debe ser')) {
      return res.status(400).json({ msg: error.message });
    }
    if (error.name === "SequelizeValidationError") {
      const errores = error.errors.map((err) => ({ campo: err.path, msj: err.message }));
      return res.status(400).json({ msg: "Errores de validación del modelo", errores });
    }
    enviarErrorServidor(res, error, "Error al modificar departamento");
  }
};

// Eliminar (soft delete) un departamento
exports.eliminar = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { id } = req.params;
    const idNum = validarID(id, 'ID de departamento');
    const departamento = await modeloDepto.findByPk(idNum);

    if (!departamento) {
      return enviarNoEncontrado(res, "Departamento");
    }

    if (departamento.estado === "Inactivo") {
      return res.status(400).json({ msg: "El departamento ya se encuentra inactivo" });
    }

    await modeloDepto.update({ estado: "Inactivo" }, { where: { id: idNum } });

    enviarExito(res, "Departamento eliminado exitosamente", { id: idNum, estado: "Inactivo" });
  } catch (error) {
    if (error.message && error.message.includes('debe ser')) {
      return res.status(400).json({ msg: error.message });
    }
    enviarErrorServidor(res, error, "Error al eliminar departamento");
  }
};

// Obtener un departamento por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const idNum = validarID(id, 'ID de departamento');
    const departamento = await modeloDepto.findByPk(idNum);

    if (!departamento) {
      return enviarNoEncontrado(res, "Departamento");
    }

    enviarExito(res, "Departamento encontrado", departamento);
  } catch (error) {
    if (error.message && error.message.includes('debe ser')) {
      return res.status(400).json({ msg: error.message });
    }
    enviarErrorServidor(res, error, "Error al obtener departamento");
  }
};

// Obtener cargos por departamento ID
exports.obtenerCargos = async (req, res) => {
  try {
    const { id } = req.params;
    const idNum = validarID(id, 'ID de departamento');
    const departamento = await modeloDepto.findByPk(idNum);

    if (!departamento) {
      return enviarNoEncontrado(res, "Departamento");
    }

    if (departamento.estado !== "Activo") {
      return res.status(400).json({
        msg: "El departamento no está activo",
        errores: [{ campo: "estado", msj: "Solo se pueden obtener cargos de departamentos activos" }]
      });
    }

    const modeloCargo = require("../models/cargo");
    const cargos = await modeloCargo.findAll({
      where: { departamento_id: idNum, estado: "Activo" },
      order: [["nombre", "ASC"]]
    });

    enviarExito(res, `Cargos del departamento ${departamento.nombre} obtenidos correctamente`, cargos, 200, {
      total: cargos.length,
      departamento: { id: departamento.id, nombre: departamento.nombre }
    });
  } catch (error) {
    if (error.message && error.message.includes('debe ser')) {
      return res.status(400).json({ msg: error.message });
    }
    enviarErrorServidor(res, error, "Error al obtener cargos por departamento");
  }
};
