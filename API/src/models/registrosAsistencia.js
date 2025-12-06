const sequelize = require("sequelize");
const db = require("../configurations/db");

const RegistroAsistencia = db.define(
  "registro_asistencia",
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
      validate: {
        isInt: {
          msg: "El ID del empleado debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID del empleado debe ser mayor a 0",
        },
      },
    },
    fecha: {
      type: sequelize.DATEONLY,
      allowNull: false,
      validate: {
        isDate: {
          msg: "La fecha debe tener un formato válido (YYYY-MM-DD)",
        },
      },
    },
    hora_entrada: {
      type: sequelize.TIME,
      allowNull: true,
    },
    hora_salida: {
      type: sequelize.TIME,
      allowNull: true,
    },
    metodo_entrada_id: {
      type: sequelize.INTEGER,
      allowNull: true,
      references: {
        model: "metodo_asistencia",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID del método de entrada debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID del método de entrada debe ser mayor a 0",
        },
      },
    },
    metodo_salida_id: {
      type: sequelize.INTEGER,
      allowNull: true,
      references: {
        model: "metodo_asistencia",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID del método de salida debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID del método de salida debe ser mayor a 0",
        },
      },
    },
    horas_trabajadas: {
      type: sequelize.DECIMAL(5, 2),
      allowNull: true,
      defaultValue: 0.0,
      validate: {
        min: {
          args: [0],
          msg: "Las horas trabajadas no pueden ser negativas",
        },
      },
    },
    estado_id: {
      type: sequelize.INTEGER,
      allowNull: false,
      references: {
        model: "estado_asistencia",
        key: "id",
      },
      validate: {
        isInt: {
          msg: "El ID del estado de asistencia debe ser un número entero",
        },
        min: {
          args: [1],
          msg: "El ID del estado de asistencia debe ser mayor a 0",
        },
      },
    },
    observaciones: {
      type: sequelize.TEXT,
      allowNull: true,
      validate: {
        len: {
          args: [0, 500],
          msg: "Las observaciones no pueden exceder 500 caracteres",
        },
      },
      set(value) {
        // Normalizar: trim
        this.setDataValue("observaciones", value ? value.trim() : value);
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
    tableName: "registros_asistencia",
    timestamps: true,
    indexes: [
      {
        fields: ["fecha"], // Índice para consultas por fecha
      },
      {
        fields: ["empleado_id"], // Índice para consultas por empleado
      },
      {
        fields: ["empleado_id", "fecha"], // Índice compuesto para consultas combinadas (NO unique)
      },
    ],
  }
);

module.exports = RegistroAsistencia;
