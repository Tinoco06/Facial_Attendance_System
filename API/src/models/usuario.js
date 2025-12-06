const sequelize = require("sequelize");
const db = require("../configurations/db");

const Usuario = db.define(
  "usuario",
  {
    id: {
      type: sequelize.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    correo: {
      type: sequelize.STRING(255),
      allowNull: false,
      unique: {
        args: true,
        msg: "Ya existe este correo de usuario",
      },
      validate: {
        isEmail: {
          msg: "El formato del correo electrónico no es válido",
        },
        notEmpty: {
          msg: "El correo electrónico no puede estar vacío",
        },
        len: {
          args: [5, 255],
          msg: "El correo debe tener entre 5 y 255 caracteres",
        },
      },
      set(value) {
        // Normalizar: convertir a minúsculas y quitar espacios
        this.setDataValue("correo", value ? value.toLowerCase().trim() : value);
      },
    },
    password: {
      type: sequelize.STRING(250),
      allowNull: false,
      validate: {
        len: {
          args: [12, 250],
          msg: "La contraseña debe tener al menos 12 caracteres",
        },
        notEmpty: {
          msg: "La contraseña no puede estar vacía",
        },
        // Validación personalizada para contraseña fuerte
        esPasswordFuerte(value) {
          // NO validar si:
          // 1. Es un hash de Argon2 (ya encriptada)
          // 2. Es una contraseña temporal del sistema (contiene TEMP_PASSWORD)
          const esHash = value.startsWith("$argon2");
          const esTemporal = value.includes("TEMP_PASSWORD");

          if (!esHash && !esTemporal) {
            const tieneMayuscula = /[A-Z]/.test(value);
            const tieneMinuscula = /[a-z]/.test(value);
            const tieneNumero = /[0-9]/.test(value);
            const tieneSimbolo = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value);

            if (!tieneMayuscula) {
              throw new Error("La contraseña debe contener al menos una letra mayúscula");
            }
            if (!tieneMinuscula) {
              throw new Error("La contraseña debe contener al menos una letra minúscula");
            }
            if (!tieneNumero) {
              throw new Error("La contraseña debe contener al menos un número");
            }
            if (!tieneSimbolo) {
              throw new Error("La contraseña debe contener al menos un símbolo especial");
            }
          }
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
    pin: {
      type: sequelize.STRING(6),
      allowNull: true,
      defaultValue: "000000",
      validate: {
        is: {
          args: /^[0-9]{6}$/,
          msg: "El PIN debe ser exactamente 6 dígitos numéricos",
        },
      },
    },
    rol: {
      type: sequelize.ENUM("Administrador", "Usuario"),
      allowNull: false,
      defaultValue: "Usuario",
      validate: {
        isIn: {
          args: [["Administrador", "Usuario"]],
          msg: "El rol debe ser 'Administrador' o 'Usuario'",
        },
      },
    },
  },
  {
    tableName: "usuarios",
    timestamps: true,
  }
);

module.exports = Usuario;
