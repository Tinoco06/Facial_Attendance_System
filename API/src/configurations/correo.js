const nodemailer = require("nodemailer");
const { USUARIO_CORREO, CONTRASENA_CORREO, SERVICIO_CORREO } = process.env;

/*
Esta configuracion es para enviar correos electrónicos 
utilizando SMTP. opt correo es un objeto que contiene las opciones
del correo a enviar, como el destinatario, asunto y cuerpo del mensaje.
*/
exports.enviarCorreo = async (datos) => {
  const transporte = nodemailer.createTransport({
    host: SERVICIO_CORREO,
    port: 587,
    secure: false, 
    auth: {
      user: USUARIO_CORREO,
      pass: CONTRASENA_CORREO,
    },
  });
  const optCorreo = {
    from: USUARIO_CORREO,
    to: datos.para,
    subject: datos.asunto,
    text: datos.descripcion,
    html: datos.html ? `<p>${datos.descripcion}</p>${datos.html}` : undefined,
  };
  return transporte.sendMail(optCorreo, (error, info) => {
    if (error) {
      return console.log(error);
    }
    console.log("Correo enviado: " + info.response);
  });
};
