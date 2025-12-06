const sequelize = require("sequelize");
const db = require("../configurations/db");

const MetodoAsistencia = db.define(
  "metodo_asistencia",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nombre: {
      type: sequelize.ENUM(
        "facial", 
        "manual", 
        "pin"
      ),
      allowNull: false,
      unique: {
        args: true,
        msg: "Ya existe este método de asistencia",
      },
    },
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
    },
  },
  {
    tableName: "metodo_asistencia",
    timestamps: true,
  }
);

module.exports = MetodoAsistencia;