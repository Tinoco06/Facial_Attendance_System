const modeloReconocimiento = require("../models/reconocimientoFacial");
const { validationResult } = require("express-validator");
const { Op } = require("sequelize");

// Imports para AWS Rekognition
const { processBase64Image } = require("../utils/imageProcessor");
const { createCollectionIfNotExists, indexFace, searchFace } = require("../services/rekognitionService");
const modeloEmpleado = require("../models/empleado");
const modeloRegistroAsistencia = require("../models/registrosAsistencia");

// Imports para funcionalidad de PIN
const { enviarCorreo } = require("../configurations/correo");
const crypto = require("crypto");
const modeloMetodoAsistencia = require("../models/metodoAsistencia");
const modeloUsuario = require("../models/usuario");

// Importar helper centralizado de asistencia
const { determinarEstadoAsistencia: determinarEstadoHelper } = require("../utils/asistenciaHelpers");

// Importar helper para obtener fecha local
const { obtenerFechaLocal } = require("../utils/validationHelpers");

/**
 * Adaptador para convertir el resultado del helper a ID numérico de estado
 * @param {string} horaEntrada - Hora en formato HH:MM:SS
 * @returns {number} - 1 (Presente), 2 (Tarde), o null para ausente
 */
const determinarEstadoAsistencia = (horaEntrada) => {
  const estado = determinarEstadoHelper(horaEntrada);

  // Mapear estado string a ID numérico:
  // 'presente' -> 1
  // 'tarde' -> 2
  // 'ausente' -> null (no debería ocurrir si se pasa horaEntrada válida)
  if (estado === 'presente') return 1;
  if (estado === 'tarde') return 2;
  return null;
};

// Función auxiliar para generar PIN numérico
function generarPinAsistencia(longitud = 6) {
  const bytes = crypto.randomBytes(longitud);
  let pin = "";

  for (let i = 0; i < bytes.length; i++) {
    // Mapea cada byte a un dígito (0-9)
    pin += (bytes[i] % 10).toString();
  }

  // Retorna exactamente la longitud especificada
  return pin.slice(0, longitud);
}

// Función auxiliar para obtener ID del método de asistencia PIN
async function obtenerIdMetodoPin() {
  try {
    const metodoPIN = await modeloMetodoAsistencia.findOne({
      where: { nombre: "pin", estado: "Activo" }
    });
    return metodoPIN ? metodoPIN.id : null;
  } catch (error) {
    console.error("Error obteniendo método PIN:", error);
    return null;
  }
}

// Función auxiliar para obtener ID del método de asistencia facial
async function obtenerIdMetodoFacial() {
  try {
    const metodoFacial = await modeloMetodoAsistencia.findOne({
      where: { nombre: "facial", estado: "Activo" }
    });
    return metodoFacial ? metodoFacial.id : null;
  } catch (error) {
    console.error("Error obteniendo método facial:", error);
    return null;
  }
}

// Listar todos los reconocimientos faciales
exports.listar = async (req, res) => {
  try {
    const reconocimientos = await modeloReconocimiento.findAll({
      where: {
        estado: "Activo" // Solo mostrar reconocimientos activos
      },
      include: [{
        association: 'empleado',
        attributes: ['id', 'nombres', 'apellidos']
      }],
      order: [["createdAt", "DESC"]] // Ordenar por fecha de creación
    });
    
    res.status(200).json({
      msg: "Reconocimientos faciales obtenidos correctamente",
      data: reconocimientos,
      total: reconocimientos.length
    });
  } catch (error) {
    console.error("Error al listar reconocimientos faciales:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo reconocimiento facial
exports.guardar = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { empleado_id, aws_face_id, imagen_url } = req.body;
    
    // Verificar si ya existe un reconocimiento facial activo para este empleado
    const reconocimientoExistente = await modeloReconocimiento.findOne({
      where: { 
        empleado_id: parseInt(empleado_id),
        estado: "Activo"
      }
    });
    
    if (reconocimientoExistente) {
      return res.status(409).json({
        msg: "Ya existe un reconocimiento facial activo para este empleado",
        errores: [{ campo: "empleado_id", msj: "Este empleado ya tiene un reconocimiento facial registrado" }]
      });
    }
    
    // Verificar si el aws_face_id ya está en uso
    const faceIdExistente = await modeloReconocimiento.findOne({
      where: { 
        aws_face_id: aws_face_id.trim(),
        estado: "Activo"
      }
    });
    
    if (faceIdExistente) {
      return res.status(409).json({
        msg: "Este AWS Face ID ya está en uso",
        errores: [{ campo: "aws_face_id", msj: "Este Face ID ya está registrado" }]
      });
    }
    
    // Crear el nuevo reconocimiento facial
    const nuevoReconocimiento = await modeloReconocimiento.create({
      empleado_id: parseInt(empleado_id),
      aws_face_id: aws_face_id.trim(),
      imagen_url: imagen_url.trim(),
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "Reconocimiento facial creado exitosamente",
      data: nuevoReconocimiento
    });
    
  } catch (error) {
    console.error("Error al crear reconocimiento facial:", error);
    
    // Manejo de errores específicos de Sequelize
    if (error.name === 'SequelizeValidationError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: err.message
      }));
      return res.status(400).json({
        msg: "Errores de validación del modelo",
        errores
      });
    }
    
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [{ campo: "empleado_id", msj: "El empleado especificado no existe" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Modificar un reconocimiento facial existente
exports.modificar = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { id } = req.params;
    const { empleado_id, aws_face_id, imagen_url, estado } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el reconocimiento por ID
    const reconocimientoExistente = await modeloReconocimiento.findByPk(id);
    
    if (!reconocimientoExistente) {
      return res.status(404).json({
        msg: "Reconocimiento facial no encontrado",
        errores: [{ campo: "id", msj: "El reconocimiento facial con este ID no existe" }]
      });
    }
    
    // Verificar si el nuevo empleado ya tiene otro reconocimiento activo
    if (empleado_id && parseInt(empleado_id) !== reconocimientoExistente.empleado_id) {
      const empleadoDuplicado = await modeloReconocimiento.findOne({
        where: {
          empleado_id: parseInt(empleado_id),
          estado: "Activo",
          id: { [Op.not]: id }
        }
      });
      
      if (empleadoDuplicado) {
        return res.status(409).json({
          msg: "Empleado ya tiene reconocimiento",
          errores: [{ campo: "empleado_id", msj: "Este empleado ya tiene un reconocimiento facial activo" }]
        });
      }
    }
    
    // Verificar si el nuevo aws_face_id ya está en uso
    if (aws_face_id && aws_face_id.trim() !== reconocimientoExistente.aws_face_id) {
      const faceIdDuplicado = await modeloReconocimiento.findOne({
        where: {
          aws_face_id: aws_face_id.trim(),
          estado: "Activo",
          id: { [Op.not]: id }
        }
      });
      
      if (faceIdDuplicado) {
        return res.status(409).json({
          msg: "AWS Face ID duplicado",
          errores: [{ campo: "aws_face_id", msj: "Este AWS Face ID ya está en uso" }]
        });
      }
    }
    
    // Actualizar el reconocimiento facial
    const [filasAfectadas] = await modeloReconocimiento.update({
      empleado_id: empleado_id !== undefined ? parseInt(empleado_id) : reconocimientoExistente.empleado_id,
      aws_face_id: aws_face_id?.trim() || reconocimientoExistente.aws_face_id,
      imagen_url: imagen_url?.trim() || reconocimientoExistente.imagen_url,
      estado: estado || reconocimientoExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el reconocimiento facial"
      });
    }
    
    // Obtener el reconocimiento actualizado
    const reconocimientoActualizado = await modeloReconocimiento.findByPk(id);
    
    res.status(200).json({
      msg: "Reconocimiento facial actualizado exitosamente",
      data: reconocimientoActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar reconocimiento facial:", error);
    
    if (error.name === 'SequelizeValidationError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: err.message
      }));
      return res.status(400).json({
        msg: "Errores de validación del modelo",
        errores
      });
    }
    
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [{ campo: "empleado_id", msj: "El empleado especificado no existe" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Eliminar (soft delete) un reconocimiento facial
exports.eliminar = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { id } = req.params;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el reconocimiento por ID
    const reconocimiento = await modeloReconocimiento.findByPk(id);
    
    if (!reconocimiento) {
      return res.status(404).json({
        msg: "Reconocimiento facial no encontrado",
        errores: [{ campo: "id", msj: "El reconocimiento facial con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (reconocimiento.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El reconocimiento facial ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloReconocimiento.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el reconocimiento facial"
      });
    }
    
    res.status(200).json({
      msg: "Reconocimiento facial eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar reconocimiento facial:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un reconocimiento facial por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const reconocimiento = await modeloReconocimiento.findByPk(id, {
      include: [{
        association: 'empleado',
        attributes: ['id', 'nombres', 'apellidos']
      }]
    });
    
    if (!reconocimiento) {
      return res.status(404).json({
        msg: "Reconocimiento facial no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "Reconocimiento facial encontrado",
      data: reconocimiento
    });
    
  } catch (error) {
    console.error("Error al obtener reconocimiento facial:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener reconocimientos por empleado
exports.obtenerPorEmpleado = async (req, res) => {
  try {
    const { empleado_id } = req.params;
    
    if (!empleado_id || isNaN(parseInt(empleado_id))) {
      return res.status(400).json({
        msg: "ID de empleado inválido",
        errores: [{ campo: "empleado_id", msj: "El ID de empleado debe ser un número válido" }]
      });
    }
    
    const reconocimientos = await modeloReconocimiento.findAll({
      where: {
        empleado_id: parseInt(empleado_id),
        estado: "Activo"
      },
      include: [{
        association: 'empleado',
        attributes: ['id', 'nombres', 'apellidos']
      }],
      order: [["createdAt", "DESC"]]
    });
    
    res.status(200).json({
      msg: "Reconocimientos faciales del empleado obtenidos correctamente",
      data: reconocimientos,
      total: reconocimientos.length
    });
    
  } catch (error) {
    console.error("Error al obtener reconocimientos por empleado:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// ========== FUNCIONES AWS REKOGNITION ==========

// Registrar rostro de empleado con AWS Rekognition
exports.registrarRostro = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { empleado_id, imagen_base64 } = req.body;

    // Verificar que el empleado existe
    const empleado = await modeloEmpleado.findByPk(empleado_id);
    if (!empleado) {
      return res.status(404).json({
        msg: `Empleado no encontrado con ID: ${empleado_id}`
      });
    }

    // Verificar que no tenga rostro ya registrado
    const reconocimientoExistente = await modeloReconocimiento.findOne({
      where: { 
        empleado_id: empleado_id,
        estado: "Activo"
      }
    });

    if (reconocimientoExistente) {
      return res.status(409).json({
        msg: "El empleado ya tiene un rostro registrado"
      });
    }

    // Crear colección si no existe
    await createCollectionIfNotExists();

    // Procesar imagen base64
    const imageBuffer = await processBase64Image(imagen_base64);

    // Indexar rostro en AWS Rekognition
    const faceResult = await indexFace(imageBuffer, empleado_id.toString());

    // Guardar en la tabla de reconocimiento facial
    const nuevoReconocimiento = await modeloReconocimiento.create({
      empleado_id: parseInt(empleado_id),
      aws_face_id: faceResult.faceId,
      imagen_url: "AWS_REKOGNITION", // Indicador de que se usa AWS
      estado: "Activo"
    });

    res.status(201).json({
      msg: "Rostro registrado exitosamente con AWS Rekognition",
      data: {
        id: nuevoReconocimiento.id,
        empleado_id: empleado.id,
        aws_face_id: faceResult.faceId,
        confidence: Math.round(faceResult.confidence)
      }
    });

  } catch (error) {
    console.error("Error registrando rostro:", error);

    // Manejar específicamente cuando no se detecta rostro
    if (error.message && error.message.includes("No se detectó ningún rostro válido")) {
      return res.status(400).json({
        msg: "No se detectó ningún rostro en la imagen",
        detalles: "Asegúrate de que tu rostro esté bien iluminado y claramente visible en la imagen."
      });
    }

    // Manejar otros errores de AWS Rekognition
    if (error.message && error.message.includes("Error indexando rostro")) {
      return res.status(400).json({
        msg: "Error procesando la imagen facial",
        detalles: "Intenta con una imagen de mejor calidad con buena iluminación."
      });
    }

    // Error genérico del servidor
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Marcar asistencia por reconocimiento facial con AWS Rekognition
exports.marcarAsistencia = async (req, res) => {
  const errores = validationResult(req);
  
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { imagen_base64 } = req.body;

    if (!imagen_base64) {
      return res.status(400).json({
        msg: "Imagen requerida",
        detalles: "No se recibió la imagen para procesar"
      });
    }

    // Obtener ID del método de asistencia facial
    const metodoFacialId = await obtenerIdMetodoFacial();
    if (!metodoFacialId) {
      return res.status(500).json({
        msg: "Error: Método de asistencia facial no configurado en el sistema"
      });
    }

    // Procesar imagen base64
    const imageBuffer = await processBase64Image(imagen_base64);

    // Buscar rostro en AWS Rekognition
    const searchResult = await searchFace(imageBuffer);

    if (!searchResult) {
      return res.status(404).json({
        msg: "No se encontró coincidencia con ningún empleado registrado (confianza < 75%)"
      });
    }


    // Buscar empleado en base de datos
    const empleado = await modeloEmpleado.findByPk(searchResult.employeeId);
    
    if (!empleado) {
      return res.status(404).json({
        msg: "Empleado no encontrado en la base de datos"
      });
    }

    // Verificar registro de asistencia de hoy
    const fechaHoy = obtenerFechaLocal();
    const ahora = new Date();
    const horaActual = ahora.toTimeString().split(' ')[0]; // HH:MM:SS

    const asistenciaHoy = await modeloRegistroAsistencia.findOne({
      where: {
        empleado_id: empleado.id,
        fecha: fechaHoy,
        estado: "Activo"
      }
    });

    let mensajeRespuesta, datosRespuesta, asistenciaActualizada;

    if (asistenciaHoy) {
      // Ya hay un registro hoy, verificar si puede marcar salida
      if (asistenciaHoy.hora_entrada && asistenciaHoy.hora_salida) {
        // Ya tiene entrada y salida - no puede marcar más
        
        return res.status(409).json({
          msg: `${empleado.nombres} ${empleado.apellidos} ya completó su registro de asistencia hoy`,
          data: {
            empleado: `${empleado.nombres} ${empleado.apellidos}`,
            fecha: asistenciaHoy.fecha,
            hora_entrada: asistenciaHoy.hora_entrada,
            hora_salida: asistenciaHoy.hora_salida,
            tipo: "completo",
            confidence: Math.round(searchResult.confidence)
          }
        });
      } else if (asistenciaHoy.hora_entrada && !asistenciaHoy.hora_salida) {
        // Solo tiene entrada, marcar salida
        asistenciaHoy.hora_salida = horaActual;
        asistenciaHoy.metodo_salida_id = metodoFacialId; // Método facial para salida
        
        // Calcular horas trabajadas
        const entrada = new Date(`1970-01-01T${asistenciaHoy.hora_entrada}`);
        const salida = new Date(`1970-01-01T${horaActual}`);
        const horasTrabajadasMs = salida.getTime() - entrada.getTime();
        const horasTrabajadas = horasTrabajadasMs / (1000 * 60 * 60);
        asistenciaHoy.horas_trabajadas = Math.round(horasTrabajadas * 100) / 100;

        asistenciaActualizada = await asistenciaHoy.save();
        
        mensajeRespuesta = `Salida registrada para ${empleado.nombres} ${empleado.apellidos}`;
        datosRespuesta = {
          empleado: `${empleado.nombres} ${empleado.apellidos}`,
          fecha: asistenciaActualizada.fecha,
          hora_entrada: asistenciaActualizada.hora_entrada,
          hora_salida: asistenciaActualizada.hora_salida,
          horas_trabajadas: asistenciaActualizada.horas_trabajadas,
          tipo: "salida",
          confidence: Math.round(searchResult.confidence),
          asistencia_id: asistenciaActualizada.id
        };
      }
    } else {
      // No hay registro hoy, crear nueva entrada
      const nuevaAsistencia = await modeloRegistroAsistencia.create({
        empleado_id: empleado.id,
        fecha: fechaHoy,
        hora_entrada: horaActual,
        metodo_entrada_id: metodoFacialId, // Método facial para entrada
        estado_id: determinarEstadoAsistencia(horaActual)
      });

      mensajeRespuesta = `Entrada registrada para ${empleado.nombres} ${empleado.apellidos}`;
      datosRespuesta = {
        empleado: `${empleado.nombres} ${empleado.apellidos}`,
        fecha: nuevaAsistencia.fecha,
        hora_entrada: nuevaAsistencia.hora_entrada,
        tipo: "entrada",
        confidence: Math.round(searchResult.confidence),
        asistencia_id: nuevaAsistencia.id
      };
    }


    res.status(201).json({
      msg: mensajeRespuesta,
      data: datosRespuesta
    });

  } catch (error) {
    console.error("Error en marcarAsistencia:", error.message);

    // Manejar específicamente cuando no se detecta rostro
    if (error.message && error.message.includes("No se detectó ningún rostro válido")) {
      return res.status(400).json({
        msg: "No se detectó ningún rostro en la imagen",
        detalles: "Asegúrate de que tu rostro esté bien iluminado y claramente visible en la imagen."
      });
    }

    // Manejar cuando no se encuentra coincidencia facial
    if (error.message && error.message.includes("No se encontró coincidencia facial")) {
      return res.status(404).json({
        msg: "No se reconoció tu rostro",
        detalles: "El rostro no coincide con ninguno registrado en el sistema."
      });
    }

    // Manejar otros errores de AWS Rekognition
    if (error.message && error.message.includes("Error buscando rostro")) {
      return res.status(400).json({
        msg: "Error procesando la imagen facial",
        detalles: "Intenta con una imagen de mejor calidad con buena iluminación."
      });
    }

    // Manejar errores de AWS específicos
    if (error.code === 'UnrecognizedClientException') {
      return res.status(500).json({
        msg: "Error de configuración AWS",
        detalles: "Las credenciales de AWS no son válidas. Contacta al administrador."
      });
    }

    if (error.code === 'AccessDenied') {
      return res.status(500).json({
        msg: "Error de permisos AWS",
        detalles: "No hay permisos para acceder a AWS Rekognition. Contacta al administrador."
      });
    }

    if (error.code === 'ResourceNotFoundException') {
      return res.status(500).json({
        msg: "Colección de reconocimiento no encontrada",
        detalles: "La colección de AWS Rekognition no existe. Contacta al administrador."
      });
    }

    // Error genérico del servidor
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : 'Error de servidor',
      detalles: "Error en el procesamiento de reconocimiento facial"
    });
  }
};

// Verificar estado del registro de un empleado para una fecha específica
exports.verificarEstadoRegistro = async (req, res) => {
  try {
    const { fecha } = req.query;

    if (!fecha) {
      return res.status(400).json({
        msg: "La fecha es requerida"
      });
    }

    // Usar el empleado_id del JWT (usuario autenticado)
    const empleadoABuscar = req.usuario.empleado_id;

    if (!empleadoABuscar) {
      return res.status(400).json({
        msg: "Usuario sin empleado asociado"
      });
    }

    // Buscar el registro de asistencia para la fecha especificada
    const registro = await modeloRegistroAsistencia.findOne({
      where: {
        empleado_id: empleadoABuscar,
        fecha: fecha,
        estado: "Activo"
      },
      include: [{
        association: 'empleado',
        attributes: ['id', 'nombres', 'apellidos']
      }]
    });

    if (registro) {
      res.status(200).json({
        msg: "Registro encontrado",
        data: {
          registro: {
            id: registro.id,
            empleado_id: registro.empleado_id,
            fecha: registro.fecha,
            hora_entrada: registro.hora_entrada,
            hora_salida: registro.hora_salida,
            empleado: registro.empleado ? `${registro.empleado.nombres} ${registro.empleado.apellidos}` : null
          }
        }
      });
    } else {
      res.status(200).json({
        msg: "No hay registro para esta fecha",
        data: {
          registro: null
        }
      });
    }

  } catch (error) {
    console.error("Error verificando estado del registro:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Solicitar PIN para marcaje de asistencia por correo
exports.solicitarPinAsistencia = async (req, res) => {
  try {
    // Obtener datos del usuario autenticado
    const empleadoId = req.usuario.empleado_id;
    const usuarioId = req.usuario.id;

    if (!empleadoId) {
      return res.status(400).json({
        msg: "Usuario sin empleado asociado"
      });
    }

    // Buscar datos completos del empleado y usuario
    const empleado = await modeloEmpleado.findOne({
      where: { id: empleadoId },
      include: [{
        association: 'usuario',
        attributes: ['correo', 'pin']
      }]
    });

    if (!empleado || !empleado.usuario) {
      return res.status(400).json({
        msg: "No se encontraron datos del empleado o usuario"
      });
    }

    // Verificar el estado actual del registro para determinar tipo (entrada/salida)
    const fechaHoy = obtenerFechaLocal();
    const registroExistente = await modeloRegistroAsistencia.findOne({
      where: {
        empleado_id: empleadoId,
        fecha: fechaHoy,
        estado: "Activo"
      }
    });

    // Determinar el tipo de marcaje
    let tipoMarcaje = "entrada";
    let mensajeTipo = "entrada";
    
    if (registroExistente) {
      if (registroExistente.hora_entrada && registroExistente.hora_salida) {
        // Ya completó entrada y salida
        return res.status(400).json({
          msg: "Ya has completado tu registro de asistencia para hoy (entrada y salida)"
        });
      } else if (registroExistente.hora_entrada && !registroExistente.hora_salida) {
        // Solo tiene entrada, próximo es salida
        tipoMarcaje = "salida";
        mensajeTipo = "salida";
      }
    }

    // Generar PIN de 6 dígitos
    const pinGenerado = generarPinAsistencia(6);
    
    // Actualizar PIN en usuario (reutilizamos el campo pin existente)
    await modeloUsuario.update(
      { pin: pinGenerado }, 
      { where: { id: empleado.usuario_id } }
    );

    // Preparar el correo con diseño profesional
    const horaActual = new Date().toLocaleTimeString("es-HN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    const fechaFormateada = new Date().toLocaleDateString("es-HN", {
      weekday: "long",
      year: "numeric", 
      month: "long",
      day: "numeric"
    });

    // Enviar correo con PIN
    await enviarCorreo({
      para: empleado.usuario.correo,
      asunto: `PIN para marcaje de asistencia - ${tipoMarcaje.toUpperCase()}`,
      descripcion: `PIN para registrar tu ${mensajeTipo} en el sistema de asistencia SISAP`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #EC2028; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">SISAP - Sistema de Asistencia</h1>
          </div>
          
          <div style="padding: 30px; background-color: #f9f9f9;">
            <h2 style="color: #EC2028;">Marcaje de Asistencia - ${tipoMarcaje.toUpperCase()}</h2>
            
            <p><strong>Empleado:</strong> ${empleado.nombres} ${empleado.apellidos}</p>
            <p><strong>Fecha:</strong> ${fechaFormateada}</p>
            <p><strong>Hora de solicitud:</strong> ${horaActual}</p>
            <p><strong>Tipo de marcaje:</strong> ${mensajeTipo.charAt(0).toUpperCase() + mensajeTipo.slice(1)}</p>
            
            <div style="background-color: white; padding: 25px; text-align: center; margin: 25px 0; border-radius: 10px; border: 3px solid #EC2028;">
              <h2 style="margin: 0; color: #EC2028;">PIN de Verificación</h2>
              <div style="font-size: 48px; font-weight: bold; color: #EC2028; letter-spacing: 8px; margin: 15px 0;">
                ${pinGenerado}
              </div>
              <p style="color: #666; margin: 0; font-size: 14px;">
                Este PIN es válido por 15 minutos
              </p>
            </div>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px;">
              <h4 style="margin-top: 0; color: #856404;">Instrucciones:</h4>
              <ol style="color: #856404; margin-bottom: 0;">
                <li>Ingresa este PIN en la aplicación</li>
                <li>Confirma tu marcaje de ${mensajeTipo}</li>
                <li>Tu asistencia quedará registrada automáticamente</li>
              </ol>
            </div>
            
            <p style="color: #666; font-size: 12px; margin-top: 20px;">
              Si no solicitaste este PIN, ignora este correo. El PIN expirará automáticamente.
            </p>
          </div>
          
          <div style="background-color: #333; padding: 15px; text-align: center;">
            <p style="color: #ccc; margin: 0; font-size: 12px;">SISAP 2025 - Sistema Integral de Asistencia Personal</p>
          </div>
        </div>
      `
    });

    // Respuesta exitosa
    res.status(200).json({
      msg: `PIN de ${mensajeTipo} enviado a tu correo electrónico`,
      data: {
        tipo_marcaje: tipoMarcaje,
        empleado: `${empleado.nombres} ${empleado.apellidos}`,
        correo: empleado.usuario.correo,
        expiracion_minutos: 15
      }
    });

  } catch (error) {
    console.error("Error solicitando PIN de asistencia:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Confirmar asistencia con PIN
exports.confirmarAsistenciaConPin = async (req, res) => {
  // Validar errores del request
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    const ers = errores.errors.map(e => ({
      campo: e.path,
      msj: e.msg
    }));
    
    return res.status(400).json({ 
      msg: "Errores de validación",
      errores: ers 
    });
  }

  try {
    const { pin } = req.body;
    
    // Obtener datos del usuario autenticado
    const empleadoId = req.usuario.empleado_id;
    const usuarioId = req.usuario.id;

    if (!empleadoId) {
      return res.status(400).json({
        msg: "Usuario sin empleado asociado"
      });
    }

    // Buscar datos completos del empleado y usuario
    const empleado = await modeloEmpleado.findOne({
      where: { id: empleadoId },
      include: [{
        association: 'usuario',
        attributes: ['id', 'correo', 'pin']
      }]
    });

    if (!empleado || !empleado.usuario) {
      return res.status(400).json({
        msg: "No se encontraron datos del empleado"
      });
    }

    // Verificar PIN
    if (empleado.usuario.pin !== pin) {
      return res.status(400).json({
        msg: "PIN incorrecto. Verifica el código que recibiste por correo."
      });
    }

    // Verificar que el PIN no sea el resetado (debe tener un PIN válido)
    if (empleado.usuario.pin === "000000") {
      return res.status(400).json({
        msg: "PIN expirado o inválido. Solicita un nuevo PIN."
      });
    }

    // Obtener ID del método de asistencia PIN
    const metodoPinId = await obtenerIdMetodoPin();
    if (!metodoPinId) {
      return res.status(500).json({
        msg: "Error: Método de asistencia PIN no configurado en el sistema"
      });
    }

    // Obtener fecha y hora actual
    const fechaHoy = obtenerFechaLocal();
    const horaActual = new Date().toTimeString().split(' ')[0]; // HH:MM:SS

    // Buscar registro existente para hoy
    const registroExistente = await modeloRegistroAsistencia.findOne({
      where: {
        empleado_id: empleadoId,
        fecha: fechaHoy,
        estado: "Activo"
      }
    });

    let mensajeRespuesta = "";
    let datosRespuesta = {};

    if (registroExistente) {
      // Ya existe un registro para hoy
      if (registroExistente.hora_entrada && registroExistente.hora_salida) {
        // Ya tiene entrada y salida
        return res.status(400).json({
          msg: `${empleado.nombres} ${empleado.apellidos} ya completó su registro de asistencia hoy`
        });
      } else if (registroExistente.hora_entrada && !registroExistente.hora_salida) {
        // Solo tiene entrada, registrar salida
        await registroExistente.update({
          hora_salida: horaActual,
          metodo_salida_id: metodoPinId // Método PIN para salida
        });

        mensajeRespuesta = `Salida registrada para ${empleado.nombres} ${empleado.apellidos}`;
        datosRespuesta = {
          empleado: `${empleado.nombres} ${empleado.apellidos}`,
          fecha: registroExistente.fecha,
          hora_entrada: registroExistente.hora_entrada,
          hora_salida: horaActual,
          tipo: "salida"
        };
      } else {
        // Solo tiene salida sin entrada (caso raro), registrar entrada
        await registroExistente.update({
          hora_entrada: horaActual,
          metodo_entrada_id: metodoPinId // Método PIN para entrada
        });

        mensajeRespuesta = `Entrada registrada para ${empleado.nombres} ${empleado.apellidos}`;
        datosRespuesta = {
          empleado: `${empleado.nombres} ${empleado.apellidos}`,
          fecha: registroExistente.fecha,
          hora_entrada: horaActual,
          tipo: "entrada"
        };
      }
    } else {
      // No hay registro hoy, crear nueva entrada
      const nuevaAsistencia = await modeloRegistroAsistencia.create({
        empleado_id: empleado.id,
        fecha: fechaHoy,
        hora_entrada: horaActual,
        metodo_entrada_id: metodoPinId, // Método PIN para entrada
        estado_id: determinarEstadoAsistencia(horaActual)
      });

      mensajeRespuesta = `Entrada registrada para ${empleado.nombres} ${empleado.apellidos}`;
      datosRespuesta = {
        empleado: `${empleado.nombres} ${empleado.apellidos}`,
        fecha: nuevaAsistencia.fecha,
        hora_entrada: nuevaAsistencia.hora_entrada,
        tipo: "entrada",
        asistencia_id: nuevaAsistencia.id
      };
    }

    // Resetear PIN después del uso exitoso
    await modeloUsuario.update(
      { pin: "000000" }, 
      { where: { id: empleado.usuario_id } }
    );

    // Respuesta exitosa
    res.status(200).json({
      msg: mensajeRespuesta,
      data: datosRespuesta
    });

  } catch (error) {
    console.error("Error confirmando asistencia con PIN:", error);
    res.status(500).json({
      msg: "Error interno del servidor", 
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};