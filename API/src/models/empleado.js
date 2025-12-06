const sequelize = require("sequelize");
const db = require("../configurations/db");

const Empleado = db.define(
  "empleado",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    usuario_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      unique: {
        msg: "Este usuario ya tiene un empleado asociado",
      },
      references: {
        model: "usuarios",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID de usuario debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID de usuario debe ser mayor a 0",
        },
      },
    },
    nombres: {
      type: sequelize.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: "Los nombres no pueden estar vacíos",
        },
        len: {
          args: [2, 100],
          msg: "Los nombres deben tener entre 2 y 100 caracteres",
        },
        is: {
          args: /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/,
          msg: "Los nombres solo pueden contener letras y espacios",
        },
        // Validación personalizada: no solo espacios
        noSoloEspacios(value) {
          if (value.trim().length === 0) {
            throw new Error("Los nombres no pueden contener solo espacios");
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
          this.setDataValue("nombres", capitalizado);
        }
      },
    },
    apellidos: {
      type: sequelize.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: "Los apellidos no pueden estar vacíos",
        },
        len: {
          args: [2, 100],
          msg: "Los apellidos deben tener entre 2 y 100 caracteres",
        },
        is: {
          args: /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/,
          msg: "Los apellidos solo pueden contener letras y espacios",
        },
        // Validación personalizada: no solo espacios
        noSoloEspacios(value) {
          if (value.trim().length === 0) {
            throw new Error("Los apellidos no pueden contener solo espacios");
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
          this.setDataValue("apellidos", capitalizado);
        }
      },
    },
    telefono: {
      type: sequelize.STRING(15),
      allowNull: true,
      validate: {
        is: {
          args: /^\+?[0-9\s\-()]+$/,
          msg: "El formato del teléfono no es válido. Solo se permiten números, espacios, guiones, paréntesis y el signo +",
        },
        len: {
          args: [8, 15],
          msg: "El teléfono debe tener entre 8 y 15 caracteres",
        },
      },
      set(value) {
        // Normalizar: eliminar espacios extra
        this.setDataValue("telefono", value ? value.trim() : value);
      },
    },
    cargo_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "cargos",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID del cargo debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID del cargo debe ser mayor a 0",
        },
      },
    },
    lugar_trabajo_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "lugares_trabajo",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID del lugar de trabajo debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID del lugar de trabajo debe ser mayor a 0",
        },
      },
    },
    modalidad_trabajo_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "modalidades_trabajo",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID de la modalidad de trabajo debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID de la modalidad de trabajo debe ser mayor a 0",
        },
      },
    },
    estado: {
      type: sequelize.ENUM("Activo", "Inactivo"),
      allowNull: false,
      defaultValue: "Activo",
      validate: {
        isIn: {
          args: [["Activo", "Inactivo"]],
          msg: "El estado debe ser 'Activo' o 'Inactivo'",
        },
      },
    },
  },
  {
    tableName: "empleados",
    timestamps: true,
  }
);

module.exports = Empleado;
