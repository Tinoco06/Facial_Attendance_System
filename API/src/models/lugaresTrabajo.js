const sequelize = require("sequelize");
const db = require("../configurations/db");

const LugarTrabajo = db.define(
  "lugares_trabajo",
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
        msg: "Ya existe este lugar de trabajo",
      },
      validate: {
        notEmpty: {
          msg: "El nombre del lugar de trabajo no puede estar vacío",
        },
        len: {
          args: [2, 100],
          msg: "El nombre del lugar de trabajo debe tener entre 2 y 100 caracteres",
        },
        is: {
          args: /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s\-]+$/,
          msg: "El nombre del lugar de trabajo solo puede contener letras, números, espacios y guiones",
        },
        // Validación personalizada: no solo espacios
        noSoloEspacios(value) {
          if (value.trim().length === 0) {
            throw new Error("El nombre del lugar de trabajo no puede contener solo espacios");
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
    direccion: {
      type: sequelize.STRING(250),
      allowNull: true,
      validate: {
        len: {
          args: [0, 250],
          msg: "La dirección no puede exceder 250 caracteres",
        },
        is: {
          args: /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ\s.,#\-°]+$/,
          msg: "La dirección solo puede contener letras, números, espacios y los caracteres: . , # - °",
        },
      },
      set(value) {
        // Normalizar: trim y convertir espacios múltiples a uno solo
        if (value) {
          this.setDataValue("direccion", value.trim().replace(/\s+/g, " "));
        }
      },
    },
    pais_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "paises",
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
    tableName: "lugares_trabajo",
    timestamps: true,
  }
);

module.exports = LugarTrabajo;
