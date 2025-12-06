//Rutas para el controlador de reconocimiento facial
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorReconocimiento = require("../controllers/controladorReconocimientoFacial");

// Importar middleware de autenticación
const { verificarToken } = require("../middleware/auth");

// Importar validaciones comunes
const {
  validarEnteroPositivo,
  validarIdParam,
  validarEstado,
} = require("../validations/validacionesComunes");

// Validaciones específicas para reconocimiento facial y PIN de asistencia
const { body } = require("express-validator");
const validarFaceId = (esOpcional = false) => {
  const validacion = body("face_id")
    .trim()
    .isLength({ min: 10, max: 255 })
    .withMessage("El face_id debe tener entre 10 y 255 caracteres")
    .matches(/^[A-Za-z0-9-_]+$/)
    .withMessage(
      "El face_id solo puede contener letras, números, guiones y guiones bajos"
    );

  return esOpcional ? validacion.optional() : validacion;
};

//Rutas de reconocimiento facial

// GET - Verificar estado del registro para una fecha
ruta.get(
  "/estado-registro",
  [verificarToken],
  controladorReconocimiento.verificarEstadoRegistro
);

// POST - Registrar rostro con AWS Rekognition
ruta.post(
  "/registrar-rostro",
  [],
  controladorReconocimiento.registrarRostro
);

// POST - Marcar asistencia con reconocimiento facial
ruta.post(
  "/marcar-asistencia",
  [verificarToken],
  controladorReconocimiento.marcarAsistencia
);

// POST - Solicitar PIN para marcaje de asistencia por correo
ruta.post(
  "/solicitar-pin-asistencia", 
  [verificarToken],
  controladorReconocimiento.solicitarPinAsistencia
);

// POST - Confirmar asistencia con PIN recibido por correo
ruta.post(
  "/confirmar-asistencia-pin",
  [
    verificarToken,
    body("pin")
      .isLength({ min: 6, max: 6 })
      .withMessage("El PIN debe tener exactamente 6 dígitos")
      .matches(/^\d{6}$/)
      .withMessage("El PIN debe contener solo números")
  ],
  controladorReconocimiento.confirmarAsistenciaConPin
);


module.exports = ruta;
