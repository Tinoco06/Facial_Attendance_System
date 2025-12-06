const sequelize = require("sequelize");
const db = require("../configurations/db");

const ReconocimientoFacial = db.define(
  "reconocimiento_facial",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    empleado_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "empleados",
        key: "id",
      },
    },
    aws_face_id: {
      type: sequelize.STRING(255),
      allowNull: false,
    },
    imagen_url: {
      type: sequelize.STRING(500),
      allowNull: false,
    },
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
    },
  },
  {
    tableName: "reconocimientos_faciales",
    timestamps: true,
  }
);

module.exports = ReconocimientoFacial;
