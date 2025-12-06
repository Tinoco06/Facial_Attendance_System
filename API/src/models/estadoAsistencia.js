const sequelize = require("sequelize");
const db = require("../configurations/db");

const EstadoAsistencia = db.define(
  "estado_asistencia",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nombre: {
      type: sequelize.ENUM("presente", "tarde", "ausente"),
      allowNull: false,
      unique: {
        args: true,
        msg: "Ya existe este estado de asistencia",
      },
    },
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
    },
  },
  {
    tableName: "estado_asistencia",
    timestamps: true,
  }
);

module.exports = EstadoAsistencia;
