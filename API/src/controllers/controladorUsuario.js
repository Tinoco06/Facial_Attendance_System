const modeloUsuario = require("../models/usuario");
const modeloEmpleado = require("../models/empleado");
const { enviarCorreo } = require("../configurations/correo");
const { Op } = require("sequelize");
const crypto = require("crypto");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const { handleValidationErrors, enviarErrorServidor, enviarNoEncontrado } = require("../utils/validationErrorHandler");

function generarCodigoNumerico(longitud) {
  const bytes = crypto.randomBytes(longitud); // genera bytes aleatorios
  let codigo = "";

  for (let i = 0; i < bytes.length; i++) {
    // Mapea cada byte a un dígito (0-9)
    codigo += (bytes[i] % 10).toString();
  }

  // Si quieres exactamente "longitud" dígitos
  return codigo.slice(0, longitud);
}

exports.inicio = async (req, res) => {
  res.json({
    nombre: "API SISAP - Sistema Integral de Asistencia Personal",
    version: "1.0.0",
    descripcion: "API REST para gestión de empleados y asistencia con reconocimiento facial",
    estado: "Activo",
    endpoints: {
      documentacion: "/api-docs",
      login: "/login",
      registro: "/registro/datos",
      empleados: "/empleado",
      asistencia: "/reconocimiento-facial",
      admin: "/admin"
    },
    mensaje: "Para más información, visita /api-docs"
  });
};

exports.generarPin = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo } = req.body;
    const usuario = await modeloUsuario.findOne({ where: { correo: correo } });

    if (!usuario) {
      return enviarNoEncontrado(res, "Usuario");
    }

    usuario.pin = generarCodigoNumerico(6);
    await usuario.save();
      enviarCorreo({
        para: correo,
        asunto: "PIN de validación - SISAP",
        descripcion: "PIN para validar tu cuenta y continuar con el registro en el sistema SISAP",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #EC2028; padding: 20px; text-align: center;">
              <h1 style="color: white; margin: 0;">SISAP - Sistema de Asistencia</h1>
            </div>
            
            <div style="padding: 30px; background-color: #f9f9f9;">
              <h2 style="color: #EC2028;">Validación de Cuenta</h2>
              
              <p>Has iniciado el proceso de registro en el sistema SISAP.</p>
              <p><strong>Correo:</strong> ${correo}</p>
              
              <div style="background-color: white; padding: 25px; text-align: center; margin: 25px 0; border-radius: 10px; border: 3px solid #EC2028;">
                <h2 style="margin: 0; color: #EC2028;">PIN de Verificación</h2>
                <div style="font-size: 48px; font-weight: bold; color: #EC2028; letter-spacing: 8px; margin: 15px 0;">
                  ${usuario.pin}
                </div>
                <p style="color: #666; margin: 0; font-size: 14px;">
                  Este PIN es válido por 15 minutos
                </p>
              </div>
              
              <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px;">
                <h4 style="margin-top: 0; color: #856404;">Instrucciones:</h4>
                <ol style="color: #856404; margin-bottom: 0;">
                  <li>Ingresa este PIN en la aplicación</li>
                  <li>Continúa con el proceso de registro</li>
                  <li>Completa tu perfil de empleado</li>
                </ol>
              </div>
              
              <p style="color: #666; font-size: 12px; margin-top: 20px;">
                Si no iniciaste este registro, ignora este correo. El PIN expirará automáticamente.
              </p>
            </div>
            
            <div style="background-color: #333; padding: 15px; text-align: center;">
              <p style="color: #ccc; margin: 0; font-size: 12px;">SISAP 2025 - Sistema Integral de Asistencia Personal</p>
            </div>
          </div>
        `
      });

    res.status(200).json({ msg: "Se generó un PIN" });
  } catch (error) {
    enviarErrorServidor(res, error);
  }
};

// Valida que el usuario tenga acceso al correo ingresado para el registro
exports.validarCorreo = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo } = req.body;
    const pin = generarCodigoNumerico(6);

    // Verificar si ya existe un usuario con este correo
    let usuario = await modeloUsuario.findOne({ where: { correo: correo } });

    if (usuario) {
      // Verificar si el usuario ya completó su registro
      if (!usuario.password.startsWith("TEMP_PASSWORD_")) {
        return res.status(409).json({
          msg: "Este correo ya está registrado en el sistema",
          errores: [{ campo: "correo", msj: "Ya existe una cuenta con este correo electrónico" }]
        });
      }

      // Usuario temporal, actualizar el PIN
      usuario.pin = pin;
      await usuario.save();
    } else {
      // Si no existe, crear usuario temporal
      usuario = await modeloUsuario.create({
        correo: correo,
        password: "TEMP_PASSWORD_" + Date.now(),
        pin: pin,
      });
    }

    // El await es para esperar que se envie el correo antes de responder
    await enviarCorreo({
      para: correo,
      asunto: "PIN de validación de correo - SISAP",
      descripcion: "PIN para validar tu correo electrónico en el sistema SISAP",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #EC2028; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">SISAP - Sistema de Asistencia</h1>
          </div>

          <div style="padding: 30px; background-color: #f9f9f9;">
            <h2 style="color: #EC2028;">Validación de Correo Electrónico</h2>

            <p>Has iniciado el proceso de validación para tu correo electrónico.</p>
            <p><strong>Correo:</strong> ${correo}</p>

            <div style="background-color: white; padding: 25px; text-align: center; margin: 25px 0; border-radius: 10px; border: 3px solid #EC2028;">
              <h2 style="margin: 0; color: #EC2028;">PIN de Verificación</h2>
              <div style="font-size: 48px; font-weight: bold; color: #EC2028; letter-spacing: 8px; margin: 15px 0;">
                ${pin}
              </div>
              <p style="color: #666; margin: 0; font-size: 14px;">
                Este PIN es válido por 15 minutos
              </p>
            </div>

            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px;">
              <h4 style="margin-top: 0; color: #856404;">Instrucciones:</h4>
              <ol style="color: #856404; margin-bottom: 0;">
                <li>Ingresa este PIN en la aplicación</li>
                <li>Valida tu correo electrónico</li>
                <li>Continúa con el proceso de registro</li>
              </ol>
            </div>

            <p style="color: #666; font-size: 12px; margin-top: 20px;">
              Si no solicitaste esta validación, ignora este correo. El PIN expirará automáticamente.
            </p>
          </div>

          <div style="background-color: #333; padding: 15px; text-align: center;">
            <p style="color: #ccc; margin: 0; font-size: 12px;">SISAP 2025 - Sistema Integral de Asistencia Personal</p>
          </div>
        </div>
      `
    });

    res.status(200).json({ msg: "PIN enviado al correo" });
  } catch (error) {
    enviarErrorServidor(res, error);
  }
};

// Verificar PIN enviado por correo
exports.verificarPin = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo, pin } = req.body;

    // Buscar usuario por correo
    const usuario = await modeloUsuario.findOne({
      where: { correo: correo },
    });

    if (!usuario) {
      return res.status(400).json({ msg: "Correo no encontrado" });
    }

    // Verificar PIN
    if (usuario.pin === pin) {
      // Determinar si es registro o recuperación de contraseña
      const esRecuperacion = !usuario.password.startsWith("TEMP_PASSWORD_");

      // Generar código aleatorio para resetear el PIN
      const nuevoPinAleatorio = generarCodigoNumerico(6);
      usuario.pin = nuevoPinAleatorio;
      await usuario.save();

      if (esRecuperacion) {
        // Generar token de recuperación válido por 15 minutos
        const recuperacionToken = jwt.sign(
          {
            correo: correo,
            tipo: 'recuperacion-password',
            exp: Math.floor(Date.now() / 1000) + (15 * 60)
          },
          process.env.JWT_SECRET || 'secretkey'
        );

        res.status(200).json({
          msg: "PIN verificado correctamente",
          data: {
            verificado: true,
            recuperacionToken: recuperacionToken
          }
        });
      } else {
        // Generar token temporal de registro válido por 30 minutos
        const registrationToken = jwt.sign(
          {
            correo: correo,
            tipo: 'registro',
            exp: Math.floor(Date.now() / 1000) + (30 * 60)
          },
          process.env.JWT_SECRET || 'secretkey'
        );

        res.status(200).json({
          msg: "PIN verificado correctamente",
          data: {
            verificado: true,
            registrationToken: registrationToken
          }
        });
      }
    } else {
      res.status(400).json({
        msg: "PIN incorrecto",
        data: { verificado: false }
      });
    }
  } catch (error) {
    enviarErrorServidor(res, error);
  }
};

exports.actualizarContrasena = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo, pin, contrasena } = req.body;
    const usuario = await modeloUsuario.findOne({ where: { correo: correo } });

    if (!usuario) {
      return enviarNoEncontrado(res, "Usuario");
    }

    if (usuario.pin == pin) {
      const hash = await argon2.hash(contrasena, {
        type: argon2.argon2id,
        memoryCost: 2 ** 16,
        timeCost: 4,
        parallelism: 2,
      });
      usuario.contrasena = hash;
      usuario.pin = "000000";
      await usuario.save();
      res.status(200).json({ msg: "Registro actualizado" });
    } else {
      res.status(400).json({ msg: "PIN incorrecto" });
    }
  } catch (error) {
    enviarErrorServidor(res, error);
  }
};

// Actualizar solo la contraseña después de verificar token de recuperación
exports.actualizarPassword = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { password } = req.body;

    // El correo viene del token verificado por el middleware
    const correo = req.recuperacionData.correo;

    const usuario = await modeloUsuario.findOne({ where: { correo: correo } });

    if (!usuario) {
      return res.status(400).json({ msg: "Usuario no encontrado" });
    }

    // Verificar que la cuenta está activa y completó el registro
    if (usuario.password.startsWith("TEMP_PASSWORD_")) {
      return res.status(400).json({ msg: "Esta cuenta no ha completado el proceso de registro" });
    }

    if (usuario.estado !== "Activo") {
      return res.status(400).json({ msg: "Usuario inactivo. Contacta al administrador" });
    }

    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 4,
      parallelism: 2,
    });

    usuario.password = hash;
    await usuario.save();

    res.status(200).json({ msg: "Contraseña actualizada correctamente" });
  } catch (error) {
    enviarErrorServidor(res, error);
  }
};

// Crear usuario completo (después de verificar PIN)
exports.crearUsuario = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo, password } = req.body;

    // El correo puede venir del token de registro (flujo normal) o del body (admin creando usuario)
    const correoAUsar = req.registrationData?.correo || correo;

    const usuario = await modeloUsuario.findOne({ where: { correo: correoAUsar } });

    if (!usuario) {
      return res.status(400).json({ msg: "Usuario no encontrado" });
    }

    // Si viene del token de registro, verificar que tenga password temporal
    // Si es admin creando, no necesita verificación de PIN
    if (req.registrationData && !usuario.password.startsWith("TEMP_PASSWORD_")) {
      return res.status(400).json({ msg: "Este usuario ya completó el registro" });
    }

    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 4,
      parallelism: 2,
    });

    // Verificar si es el primer usuario del sistema
    const totalUsuarios = await modeloUsuario.count({
      where: {
        password: {
          [Op.notLike]: 'TEMP_PASSWORD_%'
        }
      }
    });

    // Si es el primer usuario, hacerlo Administrador
    const rol = totalUsuarios === 0 ? "Administrador" : "Usuario";

    // Actualizar contraseña y rol
    usuario.password = hash;
    usuario.rol = rol;
    await usuario.save();

    res.status(201).json({
      msg: "Usuario creado correctamente",
      data: {
        id: usuario.id,
        correo: usuario.correo,
        rol: usuario.rol
      }
    });
  } catch (error) {
    enviarErrorServidor(res, error);
  }
};

// Login de usuario
exports.login = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo, password } = req.body;

    // Buscar usuario por correo
    const usuario = await modeloUsuario.findOne({
      where: { correo: correo }
    });

    if (!usuario) {
      return res.status(401).json({
        msg: "Credenciales incorrectas"
      });
    }

    // Verificar estado del usuario
    if (usuario.estado !== "Activo") {
      return res.status(401).json({
        msg: "Usuario inactivo. Contacta al administrador"
      });
    }

    // Verificar contraseña
    const passwordValida = await argon2.verify(usuario.password, password);

    if (!passwordValida) {
      return res.status(401).json({
        msg: "Credenciales incorrectas"
      });
    }

    // Buscar información del empleado
    const empleado = await modeloEmpleado.findOne({
      where: { usuario_id: usuario.id },
      include: [
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [
            {
              association: 'departamento',
              attributes: ['id', 'nombre']
            }
          ]
        }
      ]
    });

    // Generar JWT token
    const token = jwt.sign(
      {
        usuario_id: usuario.id,
        empleado_id: empleado ? empleado.id : null,
        correo: usuario.correo,
        rol: usuario.rol // Incluir rol en el JWT
      },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '24h' }
    );

    res.status(200).json({
      msg: "Login exitoso",
      data: {
        token: token,
        usuario: {
          id: usuario.id,
          correo: usuario.correo,
          rol: usuario.rol, // Incluir rol del usuario
          empleado: empleado ? {
            id: empleado.id,
            nombres: empleado.nombres,
            apellidos: empleado.apellidos,
            departamento: empleado.cargo?.departamento?.nombre,
            cargo: empleado.cargo?.nombre
          } : null
        }
      }
    });

  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Iniciar proceso de recuperacion de contraseña
exports.iniciarRecuperacion = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const { correo } = req.body;

    const usuario = await modeloUsuario.findOne({
      where: { correo: correo }
    });

    if (!usuario) {
      return res.status(404).json({
        msg: "No existe una cuenta registrada con este correo electrónico",
        errores: [{ campo: "correo", msj: "Correo no encontrado en el sistema" }]
      });
    }

    if (usuario.password.startsWith("TEMP_PASSWORD_")) {
      return res.status(400).json({
        msg: "Esta cuenta no ha completado el proceso de registro inicial",
        errores: [{ campo: "correo", msj: "Complete el registro antes de recuperar la contraseña" }]
      });
    }

    if (usuario.estado !== "Activo") {
      return res.status(400).json({
        msg: "Usuario inactivo. Contacta al administrador",
        errores: [{ campo: "correo", msj: "Cuenta desactivada" }]
      });
    }

    // Generar PIN de recuperación
    const pin = generarCodigoNumerico(6);
    usuario.pin = pin;
    await usuario.save();

    // Enviar correo con PIN de recuperación
    await enviarCorreo({
      para: correo,
      asunto: "Recuperación de contraseña - SISAP",
      descripcion: "PIN para recuperar tu contraseña en el sistema SISAP",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #EC2028; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">SISAP - Sistema de Asistencia</h1>
          </div>
          
          <div style="padding: 30px; background-color: #f9f9f9;">
            <h2 style="color: #EC2028;">Recuperación de Contraseña</h2>
            
            <p>Has solicitado recuperar tu contraseña para el sistema SISAP.</p>
            <p><strong>Correo:</strong> ${correo}</p>
            
            <div style="background-color: white; padding: 25px; text-align: center; margin: 25px 0; border-radius: 10px; border: 3px solid #EC2028;">
              <h2 style="margin: 0; color: #EC2028;">PIN de Verificación</h2>
              <div style="font-size: 48px; font-weight: bold; color: #EC2028; letter-spacing: 8px; margin: 15px 0;">
                ${pin}
              </div>
              <p style="color: #666; margin: 0; font-size: 14px;">
                Este PIN es válido por 15 minutos
              </p>
            </div>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px;">
              <h4 style="margin-top: 0; color: #856404;">Instrucciones:</h4>
              <ol style="color: #856404; margin-bottom: 0;">
                <li>Ingresa este PIN en la página de verificación</li>
                <li>Crea tu nueva contraseña</li>
                <li>Inicia sesión con tu nueva contraseña</li>
              </ol>
            </div>
            
            <p style="color: #666; font-size: 12px; margin-top: 20px;">
              Si no solicitaste este cambio, ignora este correo. El PIN expirará automáticamente.
            </p>
          </div>
          
          <div style="background-color: #333; padding: 15px; text-align: center;">
            <p style="color: #ccc; margin: 0; font-size: 12px;">SISAP 2025 - Sistema Integral de Asistencia Personal</p>
          </div>
        </div>
      `
    });

    res.status(200).json({
      msg: "PIN de recuperación enviado a tu correo electrónico",
      data: { correo: correo }
    });

  } catch (error) {
    enviarErrorServidor(res, error, "Error al iniciar recuperación de contraseña");
  }
};
