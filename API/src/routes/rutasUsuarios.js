//Aquí estarán contenidas todas las rutas de usuario
const { Router } = require("express");
const ruta = Router(); //Instanciamos el enrutador a la variable ruta

//Definimos una variable de controlador
const controladorUsuario = require("../controllers/controladorUsuario");

// Importar middleware de autenticación
const { verificarToken, verificarRol, verificarTokenRegistro, verificarTokenRecuperacion } = require("../middleware/auth");

// Importar validaciones
const {
  validarEmail,
  validarPassword,
} = require("../validations/validacionesComunes");

//Empieza la ruta definida dentro del servidor
ruta.get("/", controladorUsuario.inicio);

//Variables de peticion y respuesta
ruta.post("/validar-correo", controladorUsuario.validarCorreo);
ruta.post("/verificar-pin", controladorUsuario.verificarPin);
ruta.post("/actualizar-password", [verificarTokenRecuperacion, validarPassword("password")], controladorUsuario.actualizarPassword);

// Ruta para recuperación de contraseña
ruta.post("/recuperar-password", [validarEmail("correo")], controladorUsuario.iniciarRecuperacion);

// Ruta de login - No validar formato de password, solo verificar credenciales
ruta.post(
  "/login",
  [validarEmail("correo")],
  controladorUsuario.login
);

// Crear usuario - Durante registro (con token temporal) o Admin
ruta.post(
  "/",
  [
    // Middleware personalizado que acepta ambos tipos de token
    (req, res, next) => {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ msg: 'Token requerido' });
      }

      const token = authHeader.split(' ')[1];
      if (!token) {
        return res.status(401).json({ msg: 'Formato de token inválido' });
      }

      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey');

        if (decoded.tipo === 'registro') {
          // Token de registro - agregar datos temporales
          req.registrationData = { correo: decoded.correo };
          next();
        } else if (decoded.usuario_id) {
          // Token normal - verificar admin
          verificarToken(req, res, () => {
            verificarRol(['Administrador'])(req, res, next);
          });
        } else {
          return res.status(401).json({ msg: 'Token inválido' });
        }
      } catch (error) {
        return res.status(401).json({ msg: 'Token inválido o expirado' });
      }
    },
    validarEmail("correo"),
    validarPassword("password")
  ],
  controladorUsuario.crearUsuario
);

module.exports = ruta;
