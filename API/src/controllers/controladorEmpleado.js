const modeloEmpleado = require("../models/empleado");
const modeloUsuario = require("../models/usuario");
const { validationResult } = require("express-validator");
const { Op, transaction } = require("sequelize");
const argon2 = require("argon2");
const crypto = require("crypto");

// Listar todos los empleados
exports.listar = async (req, res) => {
  try {
    const empleados = await modeloEmpleado.findAll({
      include: [
        {
          association: 'usuario',
          attributes: ['id', 'correo', 'rol', 'estado']
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'lugarTrabajo',
          attributes: ['id', 'nombre', 'direccion'],
          include: [{
            association: 'pais',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'modalidadTrabajo',
          attributes: ['id', 'nombre']
        }
      ],
      order: [["nombres", "ASC"], ["apellidos", "ASC"]] // Ordenar alfabeticamente
    });
    
    res.status(200).json({
      msg: "Empleados obtenidos correctamente",
      data: empleados,
      total: empleados.length
    });
  } catch (error) {
    console.error("Error al listar empleados:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo empleado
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
    const {
      usuario_id,
      nombres,
      apellidos,
      telefono,
      cargo_id,
      lugar_trabajo_id,
      modalidad_trabajo_id
    } = req.body;
    
    // Verificar si ya existe un empleado asociado a ese usuario
    const usuarioExistente = await modeloEmpleado.findOne({
      where: { usuario_id: parseInt(usuario_id) }
    });
    
    if (usuarioExistente) {
      return res.status(409).json({
        msg: "Ya existe un empleado asociado a este usuario",
        errores: [{ campo: "usuario_id", msj: "Este usuario ya tiene un empleado asociado" }]
      });
    }
    
    // Crear el nuevo empleado (sin departamento_id ni pais_id - se obtienen via relaciones)
    const nuevoEmpleado = await modeloEmpleado.create({
      usuario_id: parseInt(usuario_id),
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      telefono: telefono?.trim() || null,
      cargo_id: parseInt(cargo_id),
      lugar_trabajo_id: parseInt(lugar_trabajo_id),
      modalidad_trabajo_id: parseInt(modalidad_trabajo_id),
      estado: "Activo"
    });
    
    res.status(201).json({
      msg: "Empleado creado exitosamente",
      data: nuevoEmpleado
    });
    
  } catch (error) {
    console.error("Error al crear empleado:", error);
    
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
        errores: [{ campo: "foreign_key", msj: "Una de las referencias especificadas no existe" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Modificar un empleado existente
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
    const {
      usuario_id,
      nombres,
      apellidos,
      telefono,
      cargo_id,
      lugar_trabajo_id,
      modalidad_trabajo_id,
      estado
    } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el empleado por ID
    const empleadoExistente = await modeloEmpleado.findByPk(id);
    
    if (!empleadoExistente) {
      return res.status(404).json({
        msg: "Empleado no encontrado",
        errores: [{ campo: "id", msj: "El empleado con este ID no existe" }]
      });
    }
    
    // Verificar si el usuario ya está asociado a otro empleado
    if (usuario_id && parseInt(usuario_id) !== empleadoExistente.usuario_id) {
      const usuarioDuplicado = await modeloEmpleado.findOne({
        where: {
          usuario_id: parseInt(usuario_id),
          id: { [Op.not]: id }
        }
      });
      
      if (usuarioDuplicado) {
        return res.status(409).json({
          msg: "Usuario ya asociado",
          errores: [{ campo: "usuario_id", msj: "Este usuario ya está asociado a otro empleado" }]
        });
      }
    }
    
    // Actualizar el empleado (sin departamento_id ni pais_id)
    const [filasAfectadas] = await modeloEmpleado.update({
      usuario_id: usuario_id !== undefined ? parseInt(usuario_id) : empleadoExistente.usuario_id,
      nombres: nombres?.trim() || empleadoExistente.nombres,
      apellidos: apellidos?.trim() || empleadoExistente.apellidos,
      telefono: telefono?.trim() || empleadoExistente.telefono,
      cargo_id: cargo_id !== undefined ? parseInt(cargo_id) : empleadoExistente.cargo_id,
      lugar_trabajo_id: lugar_trabajo_id !== undefined ? parseInt(lugar_trabajo_id) : empleadoExistente.lugar_trabajo_id,
      modalidad_trabajo_id: modalidad_trabajo_id !== undefined ? parseInt(modalidad_trabajo_id) : empleadoExistente.modalidad_trabajo_id,
      estado: estado || empleadoExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el empleado"
      });
    }
    
    // Obtener el empleado actualizado
    const empleadoActualizado = await modeloEmpleado.findByPk(id);
    
    res.status(200).json({
      msg: "Empleado actualizado exitosamente",
      data: empleadoActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar empleado:", error);
    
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
        errores: [{ campo: "foreign_key", msj: "Una de las referencias especificadas no existe" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Eliminar (soft delete) un empleado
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
    
    // Buscar el empleado por ID
    const empleado = await modeloEmpleado.findByPk(id);
    
    if (!empleado) {
      return res.status(404).json({
        msg: "Empleado no encontrado",
        errores: [{ campo: "id", msj: "El empleado con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (empleado.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El empleado ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloEmpleado.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el empleado"
      });
    }
    
    res.status(200).json({
      msg: "Empleado eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar empleado:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un empleado por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const empleado = await modeloEmpleado.findByPk(id, {
      include: [
        {
          association: 'usuario',
          attributes: ['id', 'correo', 'rol', 'estado']
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'lugarTrabajo',
          attributes: ['id', 'nombre', 'direccion'],
          include: [{
            association: 'pais',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'modalidadTrabajo',
          attributes: ['id', 'nombre']
        }
      ]
    });
    
    if (!empleado) {
      return res.status(404).json({
        msg: "Empleado no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "Empleado encontrado",
      data: empleado
    });
    
  } catch (error) {
    console.error("Error al obtener empleado:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener perfil del empleado actual (para el dashboard)
exports.obtenerMiPerfil = async (req, res) => {
  try {
    // Obtener empleado_id del token JWT (viene del middleware verificarToken)
    const empleado_id = req.usuario.empleado_id;
    
    if (!empleado_id) {
      return res.status(400).json({
        msg: "No se encontró información del empleado asociado a este usuario"
      });
    }
    
    const empleado = await modeloEmpleado.findByPk(empleado_id, {
      include: [
        {
          association: 'usuario',
          attributes: ['id', 'correo', 'rol', 'estado', 'createdAt']
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'lugarTrabajo',
          attributes: ['id', 'nombre', 'direccion'],
          include: [{
            association: 'pais',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'modalidadTrabajo',
          attributes: ['id', 'nombre']
        }
      ]
    });

    if (!empleado) {
      return res.status(404).json({
        msg: "No se encontró información del empleado"
      });
    }

    // Formatear los datos para el frontend
    const perfilEmpleado = {
      id: empleado.id,
      nombre: `${empleado.nombres} ${empleado.apellidos}`,
      nombres: empleado.nombres,
      apellidos: empleado.apellidos,
      // codigo: `EMP${empleado.id.toString().padStart(3, '0')}`, // Código removido según solicitud
      email: empleado.usuario?.correo || '',
      telefono: empleado.telefono || '',
      departamento: empleado.cargo?.departamento?.nombre || '',
      cargo: empleado.cargo?.nombre || '',
      ubicacion: empleado.lugarTrabajo?.nombre || '',
      modalidad: empleado.modalidadTrabajo?.nombre || '',
      fechaIngreso: empleado.usuario?.createdAt ? new Date(empleado.usuario.createdAt).toLocaleDateString('es-HN') : '',
      estado: empleado.estado,
      // Para las iniciales del avatar
      iniciales: `${empleado.nombres.charAt(0)}${empleado.apellidos.charAt(0)}`
    };
    
    res.status(200).json({
      msg: "Perfil obtenido exitosamente",
      data: perfilEmpleado
    });
    
  } catch (error) {
    console.error("Error al obtener perfil del empleado:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Actualizar perfil del empleado actual (campos limitados que el usuario puede editar)
exports.actualizarMiPerfil = async (req, res) => {
  try {
    // Obtener empleado_id del token JWT (viene del middleware verificarToken)
    const empleado_id = req.usuario.empleado_id;
    
    if (!empleado_id) {
      return res.status(400).json({
        msg: "No se encontró información del empleado asociado a este usuario"
      });
    }

    const { nombres, apellidos, telefono } = req.body;
    
    // Validar que al menos un campo sea proporcionado
    if (!nombres && !apellidos && !telefono) {
      return res.status(400).json({
        msg: "Debe proporcionar al menos un campo para actualizar",
        errores: [{ campo: "general", msj: "No hay datos para actualizar" }]
      });
    }

    // Buscar el empleado
    const empleado = await modeloEmpleado.findByPk(empleado_id);
    
    if (!empleado) {
      return res.status(404).json({
        msg: "No se encontró el empleado"
      });
    }

    // Construir objeto de actualización solo con campos proporcionados
    const datosActualizacion = {};
    if (nombres) datosActualizacion.nombres = nombres.trim();
    if (apellidos) datosActualizacion.apellidos = apellidos.trim();
    if (telefono) datosActualizacion.telefono = telefono.trim();

    // Actualizar empleado
    const [filasAfectadas] = await modeloEmpleado.update(
      datosActualizacion,
      { where: { id: empleado_id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudieron actualizar los datos"
      });
    }

    // Obtener datos actualizados para respuesta
    const empleadoActualizado = await modeloEmpleado.findByPk(empleado_id, {
      include: [
        {
          association: 'usuario',
          attributes: ['id', 'correo', 'rol', 'estado', 'createdAt']
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'lugarTrabajo',
          attributes: ['id', 'nombre', 'direccion'],
          include: [{
            association: 'pais',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'modalidadTrabajo',
          attributes: ['id', 'nombre']
        }
      ]
    });

    const perfilActualizado = {
      id: empleadoActualizado.id,
      nombre: `${empleadoActualizado.nombres} ${empleadoActualizado.apellidos}`,
      nombres: empleadoActualizado.nombres,
      apellidos: empleadoActualizado.apellidos,
      email: empleadoActualizado.usuario?.correo || '',
      telefono: empleadoActualizado.telefono || '',
      departamento: empleadoActualizado.cargo?.departamento?.nombre || '',
      cargo: empleadoActualizado.cargo?.nombre || '',
      ubicacion: empleadoActualizado.lugarTrabajo?.nombre || '',
      modalidad: empleadoActualizado.modalidadTrabajo?.nombre || '',
      fechaIngreso: empleadoActualizado.usuario?.createdAt ? new Date(empleadoActualizado.usuario.createdAt).toLocaleDateString('es-HN') : '',
      estado: empleadoActualizado.estado,
      iniciales: `${empleadoActualizado.nombres.charAt(0)}${empleadoActualizado.apellidos.charAt(0)}`
    };
    
    res.status(200).json({
      msg: "Perfil actualizado correctamente",
      data: perfilActualizado
    });
    
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Función auxiliar para generar PIN numérico
function generarCodigoNumerico(longitud) {
  const bytes = crypto.randomBytes(longitud);
  let codigo = "";
  
  for (let i = 0; i < bytes.length; i++) {
    codigo += (bytes[i] % 10).toString();
  }
  
  return codigo.slice(0, longitud);
}

// Crear usuario y empleado en una sola transacción
exports.crearUsuarioYEmpleado = async (req, res) => {
  const errores = validationResult(req);
  let ers = [];
  
  errores.errors.forEach((e) => {
    ers.push({ campo: e.path, msj: e.msg });
  });
  
  if (ers.length > 0) {
    return res.status(400).json({
      msg: "Errores de validación",
      errores: ers
    });
  }
  
  // Iniciar transacción para asegurar consistencia
  const t = await modeloUsuario.sequelize.transaction();
  
  try {
    const {
      // Datos de usuario
      correo,
      password,
      rol = 'Usuario',
      
      // Datos de empleado
      nombres,
      apellidos,
      telefono,
      cargo_id,
      lugar_trabajo_id,
      modalidad_trabajo_id
    } = req.body;
    
    // Verificar si ya existe un usuario con ese correo
    const usuarioExistente = await modeloUsuario.findOne({
      where: { correo: correo },
      transaction: t
    });
    
    if (usuarioExistente) {
      await t.rollback();
      return res.status(400).json({
        msg: "Ya existe un usuario con este correo electrónico"
      });
    }
    
    // Crear el usuario
    const passwordHash = await argon2.hash(password);
    const pin = generarCodigoNumerico(6);
    
    const nuevoUsuario = await modeloUsuario.create({
      correo: correo,
      password: passwordHash,
      rol: rol,
      pin: pin,
      estado: 'Activo'
    }, { transaction: t });
    
    // Crear el empleado vinculado al usuario (sin departamento_id ni pais_id)
    const nuevoEmpleado = await modeloEmpleado.create({
      usuario_id: nuevoUsuario.id,
      nombres: nombres,
      apellidos: apellidos,
      telefono: telefono || null,
      cargo_id: parseInt(cargo_id),
      modalidad_trabajo_id: parseInt(modalidad_trabajo_id),
      lugar_trabajo_id: parseInt(lugar_trabajo_id),
      estado: 'Activo'
    }, { transaction: t });
    
    // Confirmar la transacción
    await t.commit();
    
    // Cargar el empleado con sus relaciones para la respuesta (includes anidados)
    const empleadoCompleto = await modeloEmpleado.findByPk(nuevoEmpleado.id, {
      include: [
        { association: 'usuario', attributes: ['id', 'correo', 'rol', 'pin'] },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['id', 'nombre']
          }]
        },
        {
          association: 'lugarTrabajo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'pais',
            attributes: ['id', 'nombre']
          }]
        },
        { association: 'modalidadTrabajo', attributes: ['id', 'nombre'] }
      ]
    });
    
    res.status(201).json({
      msg: "Usuario y empleado creados exitosamente",
      data: empleadoCompleto
    });
    
  } catch (error) {
    // Rollback en caso de error
    await t.rollback();
    
    console.error("Error al crear usuario y empleado:", error);
    res.status(500).json({
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};