const sequelize = require("sequelize");
const db = require("../configurations/db");

const Modalidad = db.define(
  "modalidad",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nombre: {
      type: sequelize.STRING(50),
      allowNull: false,
      unique: {
        args: true,
        msg: "Este tipo de modalidad ya existe",
      },
      validate: {
        notEmpty: {
          msg: "El nombre de la modalidad no puede estar vacío",
        },
        len: {
          args: [2, 50],
          msg: "El nombre de la modalidad debe tener entre 2 y 50 caracteres",
        },
        is: {
          args: /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s\-]+$/,
          msg: "El nombre de la modalidad solo puede contener letras, espacios y guiones",
        },
        // Validación personalizada: no solo espacios
        noSoloEspacios(value) {
          if (value.trim().length === 0) {
            throw new Error("El nombre de la modalidad no puede contener solo espacios");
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
          msg: "La descripción de la modalidad no puede exceder 250 caracteres",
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
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
    },
  },
  {
    tableName: "modalidades_trabajo",
    timestamps: true,
  }
);

module.exports = Modalidad;
