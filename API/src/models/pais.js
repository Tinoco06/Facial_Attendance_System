const sequelize = require("sequelize");
const db = require("../configurations/db");

const Pais = db.define(
  "pais",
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
        msg: "Ya existe este pais",
      },
      validate: {
        notEmpty: {
          msg: "El nombre del país no puede estar vacío",
        },
        len: {
          args: [2, 100],
          msg: "El nombre del país debe tener entre 2 y 100 caracteres",
        },
        is: {
          args: /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/,
          msg: "El nombre del país solo puede contener letras y espacios",
        },
        // Validación personalizada: no solo espacios
        noSoloEspacios(value) {
          if (value.trim().length === 0) {
            throw new Error("El nombre del país no puede contener solo espacios");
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
    zona_horaria: {
      type: sequelize.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: "La zona horaria no puede estar vacía",
        },
        len: {
          args: [3, 100],
          msg: "La zona horaria debe tener entre 3 y 100 caracteres",
        },
        is: {
          args: /^[a-zA-Z0-9_\/\+\-]+$/,
          msg: "La zona horaria debe seguir el formato IANA (ej: America/El_Salvador, UTC, GMT-5)",
        },
      },
      set(value) {
        // Normalizar: trim
        if (value) {
          this.setDataValue("zona_horaria", value.trim());
        }
      },
    },
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
    },
  },
  {
    tableName: "paises",
    timestamps: true,
  }
);

module.exports = Pais;
