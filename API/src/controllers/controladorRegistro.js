const modeloPais = require("../models/pais");
const modeloDepartamento = require("../models/departamento");
const modeloCargo = require("../models/cargo");
const modeloModalidadTrabajo = require("../models/modalidadesTrabajo");
const modeloLugarTrabajo = require("../models/lugaresTrabajo");

exports.obtenerDatosRegistro = async (req, res) => {
  try {
    const [paises, departamentos, cargos, modalidades, lugares] = await Promise.all([
      modeloPais.findAll({
        where: { estado: "Activo" },
        attributes: ['id', 'nombre', 'createdAt', 'updatedAt'],
        order: [["nombre", "ASC"]]
      }),
      modeloDepartamento.findAll({
        where: { estado: "Activo" },
        attributes: ['id', 'nombre', 'createdAt', 'updatedAt'],
        order: [["nombre", "ASC"]]
      }),
      modeloCargo.findAll({
        where: { estado: "Activo" },
        attributes: ['id', 'nombre', 'departamento_id', 'descripcion', 'createdAt', 'updatedAt'],
        order: [["nombre", "ASC"]]
      }),
      modeloModalidadTrabajo.findAll({
        where: { estado: "Activo" },
        attributes: ['id', 'nombre', 'descripcion', 'createdAt', 'updatedAt'],
        order: [["nombre", "ASC"]]
      }),
      modeloLugarTrabajo.findAll({
        where: { estado: "Activo" },
        attributes: ['id', 'nombre', 'pais_id', 'direccion', 'createdAt', 'updatedAt'],
        order: [["nombre", "ASC"]]
      })
    ]);

    res.status(200).json({
      msg: "Datos de registro obtenidos correctamente",
      data: {
        paises,
        departamentos,
        cargos,
        modalidades,
        lugares
      }
    });
  } catch (error) {
    console.error("Error al obtener datos de registro:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};