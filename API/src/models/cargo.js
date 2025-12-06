const sequelize = require("sequelize");
const db = require("../configurations/db");

const Cargo = db.define(
  "cargo",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nombre: {
      type: sequelize.STRING(100),
      allowNull: false,
      unique: {
        args: true,
        msg: "Este cargo ya existe",
      },
      validate: {
        notEmpty: {
          msg: "El nombre del cargo no puede estar vacío",
        },
        len: {
          args: [2, 100],
          msg: "El nombre del cargo debe tener entre 2 y 100 caracteres",
        },
        is: {
          args: /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/,
          msg: "El nombre del cargo solo puede contener letras y espacios",
        },
        // Validación personalizada: no solo espacios
        noSoloEspacios(value) {
          if (value.trim().length === 0) {
            throw new Error("El nombre del cargo no puede contener solo espacios");
          }
        },
      },
      set(value) {
        // Normalizar: trim y convertir espacios múltiples a uno solo
        if (value) {
          const normalizado = value.trim().replace(/\s+/g, " ");
          // Capitalizar primera letra de cada palabra
          const capitalizado = normalizado
            .split(" ")
            .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
            .join(" ");
          this.setDataValue("nombre", capitalizado);
        }
      },
    },
    descripcion: {
      type: sequelize.STRING(250),
      allowNull: true,
      validate: {
        len: {
          args: [0, 250],
          msg: "La descripción del cargo no puede exceder 250 caracteres",
        },
        is: {
          args: /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s.,;:()\-]+$/,
          msg: "La descripción solo puede contener letras, números, espacios y los caracteres: . , ; : ( ) -",
        },
      },
      set(value) {
        // Normalizar: trim y convertir espacios múltiples a uno solo
        if (value) {
          this.setDataValue("descripcion", value.trim().replace(/\s+/g, " "));
        }
      },
    },
    departamento_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "departamentos",
        key: "id",
      },
    },
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
    },
  },
  {
    tableName: "cargos",
    timestamps: true,
  }
);

module.exports = Cargo;
