const modeloRegistroAsistencia = require("../models/registrosAsistencia");
const modeloEmpleado = require("../models/empleado");
const modeloCargo = require("../models/cargo");
const modeloDepartamento = require("../models/departamento");
const modeloEstadoAsistencia = require("../models/estadoAsistencia");
const modeloMetodoAsistencia = require("../models/metodoAsistencia");
const { Op } = require("sequelize");
const { validarPaginacion, calcularHorasTrabajadas, sanitizarTexto, obtenerFechaLocal } = require("../utils/validationHelpers");
const { handleValidationErrors, enviarNoEncontrado, enviarExito, enviarErrorServidor } = require("../utils/validationErrorHandler");

// Listar todos los registros de asistencia
exports.listar = async (req, res) => {
  try {
    const { fecha, empleado_id, limit, offset } = req.query;

    // Validar parámetros de paginación
    const { limit: limitNum, offset: offsetNum } = validarPaginacion(limit, offset);

    // Construir filtros dinámicos
    const filtros = {
      estado: "Activo" // Solo mostrar registros activos
    };
    if (fecha) filtros.fecha = fecha;
    if (empleado_id) filtros.empleado_id = parseInt(empleado_id);

    const registros = await modeloRegistroAsistencia.findAndCountAll({
      where: filtros,
      order: [["fecha", "DESC"], ["createdAt", "DESC"]],
      limit: limitNum,
      offset: offsetNum,
      include: [
        {
          model: modeloEmpleado,
          as: "empleado",
          attributes: ["id", "nombres", "apellidos"],
          include: [
            {
              model: modeloCargo,
              as: "cargo",
              attributes: ["id", "nombre"],
              include: [
                {
                  model: modeloDepartamento,
                  as: "departamento",
                  attributes: ["id", "nombre"]
                }
              ]
            }
          ]
        },
        {
          model: modeloEstadoAsistencia,
          as: "estadoAsistencia",
          attributes: ["id", "nombre"]
        },
        {
          model: modeloMetodoAsistencia,
          as: "metodoEntrada",
          attributes: ["id", "nombre"]
        },
        {
          model: modeloMetodoAsistencia,
          as: "metodoSalida",
          attributes: ["id", "nombre"]
        },
      ]
    });
    
    res.status(200).json({
      msg: "Registros de asistencia obtenidos correctamente",
      data: registros.rows,
      total: registros.count,
      pagination: {
        limit: limitNum,
        offset: offsetNum,
        hasNext: (offsetNum + limitNum) < registros.count
      }
    });
  } catch (error) {
    console.error("Error al listar registros de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Crear un nuevo registro de asistencia
exports.guardar = async (req, res) => {
  if (handleValidationErrors(req, res)) return;

  try {
    const {
      empleado_id,
      fecha,
      hora_entrada,
      hora_salida,
      metodo_entrada_id,
      metodo_salida_id,
      estado_id,
      observaciones
    } = req.body;

    // Verificar que el empleado existe
    const empleadoExistente = await modeloEmpleado.findByPk(empleado_id);
    if (!empleadoExistente) {
      return enviarNoEncontrado(res, "Empleado");
    }

    // Calcular horas trabajadas usando el helper mejorado
    let horasTrabajadasCalculadas = 0;
    if (hora_entrada && hora_salida) {
      try {
        horasTrabajadasCalculadas = calcularHorasTrabajadas(hora_entrada, hora_salida);
      } catch (error) {
        return res.status(400).json({
          msg: "Error al calcular horas trabajadas",
          errores: [{ campo: "hora_entrada", msj: error.message }]
        });
      }
    }

    // Crear el nuevo registro de asistencia
    const nuevoRegistro = await modeloRegistroAsistencia.create({
      empleado_id,
      fecha,
      hora_entrada: hora_entrada || null,
      hora_salida: hora_salida || null,
      metodo_entrada_id: metodo_entrada_id || null,
      metodo_salida_id: metodo_salida_id || null,
      horas_trabajadas: horasTrabajadasCalculadas,
      estado_id,
      observaciones: sanitizarTexto(observaciones),
      estado: "Activo"
    });
    
    // Obtener el registro creado con todas las relaciones
    const registroCompleto = await modeloRegistroAsistencia.findByPk(nuevoRegistro.id, {
      include: [
        {
          model: modeloEmpleado,
          as: "empleado",
          attributes: ["id", "nombres", "apellidos"]
        },
        {
          model: modeloEstadoAsistencia,
          as: "estadoAsistencia",
          attributes: ["id", "nombre"]
        }
      ]
    });

    enviarExito(res, "Registro de asistencia creado exitosamente", registroCompleto, 201);
    
  } catch (error) {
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

    if (error.name === 'SequelizeUniqueConstraintError') {
      const errores = error.errors.map(err => ({
        campo: err.path,
        msj: `Ya existe un registro para esta combinación`
      }));
      return res.status(409).json({
        msg: "Error de duplicación",
        errores
      });
    }

    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({
        msg: "Error de referencia",
        errores: [{ campo: "relacion", msj: "Uno de los IDs proporcionados no es válido" }]
      });
    }

    enviarErrorServidor(res, error, "Error al crear registro de asistencia");
  }
};

// Modificar un registro de asistencia existente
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
      hora_entrada,
      hora_salida, 
      metodo_entrada_id,
      metodo_salida_id,
      estado_id,
      observaciones 
    } = req.body;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el registro por ID
    const registroExistente = await modeloRegistroAsistencia.findByPk(id);
    
    if (!registroExistente) {
      return res.status(404).json({
        msg: "Registro de asistencia no encontrado",
        errores: [{ campo: "id", msj: "El registro de asistencia con este ID no existe" }]
      });
    }
    
    // Calcular nuevas horas trabajadas
    let horasTrabajadasCalculadas = registroExistente.horas_trabajadas;
    const nuevaHoraEntrada = hora_entrada || registroExistente.hora_entrada;
    const nuevaHoraSalida = hora_salida || registroExistente.hora_salida;
    
    if (nuevaHoraEntrada && nuevaHoraSalida) {
      const entrada = new Date(`1970-01-01 ${nuevaHoraEntrada}`);
      const salida = new Date(`1970-01-01 ${nuevaHoraSalida}`);
      
      if (salida > entrada) {
        const diferencia = salida - entrada;
        horasTrabajadasCalculadas = diferencia / (1000 * 60 * 60); // Convertir a horas
      }
    }
    
    // Actualizar el registro de asistencia
    const [filasAfectadas] = await modeloRegistroAsistencia.update({
      hora_entrada: hora_entrada || registroExistente.hora_entrada,
      hora_salida: hora_salida || registroExistente.hora_salida,
      metodo_entrada_id: metodo_entrada_id || registroExistente.metodo_entrada_id,
      metodo_salida_id: metodo_salida_id || registroExistente.metodo_salida_id,
      horas_trabajadas: horasTrabajadasCalculadas,
      estado_id: estado_id || registroExistente.estado_id,
      observaciones: observaciones?.trim() || registroExistente.observaciones,
      estado: req.body.estado || registroExistente.estado
    }, {
      where: { id: id }
    });
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se realizaron cambios en el registro de asistencia"
      });
    }
    
    // Obtener el registro actualizado
    const registroActualizado = await modeloRegistroAsistencia.findByPk(id, {
      include: [
        {
          model: require("../models/empleado"),
          as: "empleado",
          attributes: ["id", "codigo_empleado", "nombres", "apellidos"]
        },
        {
          model: require("../models/estadoAsistencia"),
          as: "estadoAsistencia",
          attributes: ["id", "nombre"]
        }
      ]
    });
    
    res.status(200).json({
      msg: "Registro de asistencia actualizado exitosamente",
      data: registroActualizado
    });
    
  } catch (error) {
    console.error("Error al modificar registro de asistencia:", error);
    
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
        errores: [{ campo: "relacion", msj: "Uno de los IDs proporcionados no es válido" }]
      });
    }
    
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Eliminar (soft delete) un registro de asistencia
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
    const { id } = req.params; // Usar params en lugar de query
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    // Buscar el registro por ID
    const registro = await modeloRegistroAsistencia.findByPk(id);
    
    if (!registro) {
      return res.status(404).json({
        msg: "Registro de asistencia no encontrado",
        errores: [{ campo: "id", msj: "El registro de asistencia con este ID no existe" }]
      });
    }
    
    // Verificar si ya está inactivo
    if (registro.estado === "Inactivo") {
      return res.status(400).json({
        msg: "El registro de asistencia ya se encuentra inactivo"
      });
    }
    
    // Realizar soft delete
    const [filasAfectadas] = await modeloRegistroAsistencia.update(
      { estado: "Inactivo" },
      { where: { id: id } }
    );
    
    if (filasAfectadas === 0) {
      return res.status(400).json({
        msg: "No se pudo eliminar el registro de asistencia"
      });
    }
    
    res.status(200).json({
      msg: "Registro de asistencia eliminado exitosamente",
      data: { id: id, estado: "Inactivo" }
    });
    
  } catch (error) {
    console.error("Error al eliminar registro de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener un registro de asistencia por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        msg: "ID inválido",
        errores: [{ campo: "id", msj: "El ID debe ser un número válido" }]
      });
    }
    
    const registro = await modeloRegistroAsistencia.findByPk(id, {
      include: [
        {
          model: require("../models/empleado"),
          as: "empleado",
          attributes: ["id", "nombres", "apellidos"],
          include: [
            {
              model: require("../models/departamento"),
              as: "departamento",
              attributes: ["id", "nombre"]
            },
            {
              model: require("../models/cargo"),
              as: "cargo",
              attributes: ["id", "nombre"]
            }
          ]
        },
        {
          model: require("../models/estadoAsistencia"),
          as: "estadoAsistencia",
          attributes: ["id", "nombre"]
        },
        {
          model: require("../models/metodoAsistencia"),
          as: "metodoEntrada",
          attributes: ["id", "nombre"]
        },
        {
          model: require("../models/metodoAsistencia"),
          as: "metodoSalida",
          attributes: ["id", "nombre"]
        },
      ]
    });
    
    if (!registro) {
      return res.status(404).json({
        msg: "Registro de asistencia no encontrado"
      });
    }
    
    res.status(200).json({
      msg: "Registro de asistencia encontrado",
      data: registro
    });
    
  } catch (error) {
    console.error("Error al obtener registro de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener registros de asistencia por empleado
exports.obtenerPorEmpleado = async (req, res) => {
  try {
    const { empleado_id } = req.params;
    const { fecha_inicio, fecha_fin, limit = 30 } = req.query;
    
    if (!empleado_id || isNaN(parseInt(empleado_id))) {
      return res.status(400).json({
        msg: "ID de empleado inválido",
        errores: [{ campo: "empleado_id", msj: "El ID del empleado debe ser un número válido" }]
      });
    }
    
    // Construir filtros de fecha
    const filtrosFecha = {};
    if (fecha_inicio && fecha_fin) {
      filtrosFecha.fecha = {
        [Op.between]: [fecha_inicio, fecha_fin]
      };
    } else if (fecha_inicio) {
      filtrosFecha.fecha = {
        [Op.gte]: fecha_inicio
      };
    } else if (fecha_fin) {
      filtrosFecha.fecha = {
        [Op.lte]: fecha_fin
      };
    }
    
    const registros = await modeloRegistroAsistencia.findAll({
      where: {
        empleado_id: empleado_id,
        estado: "Activo", // Solo registros activos
        ...filtrosFecha
      },
      order: [["fecha", "DESC"]],
      limit: parseInt(limit),
      include: [
        {
          model: require("../models/estadoAsistencia"),
          as: "estadoAsistencia",
          attributes: ["id", "nombre"]
        },
        {
          model: require("../models/metodoAsistencia"),
          as: "metodoEntrada",
          attributes: ["id", "nombre"]
        },
        {
          model: require("../models/metodoAsistencia"),
          as: "metodoSalida",
          attributes: ["id", "nombre"]
        }
      ]
    });
    
    res.status(200).json({
      msg: "Registros de asistencia del empleado obtenidos correctamente",
      data: registros,
      total: registros.length
    });
    
  } catch (error) {
    console.error("Error al obtener registros por empleado:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener registros de asistencia del usuario autenticado (últimos 10)
exports.misRegistros = async (req, res) => {
  try {
    // Obtener empleado_id del token JWT (viene del middleware verificarToken)
    const empleado_id = req.usuario.empleado_id;
    
    if (!empleado_id) {
      return res.status(400).json({
        msg: "No se encontró información del empleado asociado a este usuario"
      });
    }

    const { limit = 10, offset = 0, fecha } = req.query;
    
    // Construir filtros dinámicos
    const filtros = {
      empleado_id: empleado_id,
      estado: "Activo"
    };
    
    // Agregar filtro por fecha si se proporciona
    if (fecha) {
      filtros.fecha = fecha;
    }
    
    const registros = await modeloRegistroAsistencia.findAndCountAll({
      where: filtros,
      include: [{
        model: modeloEstadoAsistencia,
        as: 'estadoAsistencia',
        attributes: ['nombre']
      }],
      order: [["fecha", "DESC"], ["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: [
        'id',
        'fecha',
        'hora_entrada', 
        'hora_salida',
        'estado_id',
        'observaciones',
        'createdAt',
        'updatedAt'
      ]
    });
    
    // Calcular horas trabajadas para cada registro
    const registrosConHoras = registros.rows.map(registro => {
      let horasTrabajadas = null;
      
      if (registro.hora_entrada && registro.hora_salida) {
        // Usar las horas originales de la BD (formato 24h) ANTES del formateo
        const entrada = new Date(`1970-01-01T${registro.hora_entrada}`);
        const salida = new Date(`1970-01-01T${registro.hora_salida}`);
        const diferenciaMs = salida.getTime() - entrada.getTime();
        
        // Validar que la diferencia sea positiva
        if (diferenciaMs > 0) {
          const horas = Math.floor(diferenciaMs / (1000 * 60 * 60));
          const minutos = Math.floor((diferenciaMs % (1000 * 60 * 60)) / (1000 * 60));
          horasTrabajadas = `${horas}h ${minutos}m`;
        } else {
          horasTrabajadas = "0h 0m";
        }
      }
      
      return {
        id: registro.id,
        fecha: registro.fecha,
        hora_entrada: registro.hora_entrada ? 
          new Date(`1970-01-01T${registro.hora_entrada}`).toLocaleTimeString('es-HN', {
            hour: '2-digit',
            minute: '2-digit'
          }) : null,
        hora_salida: registro.hora_salida ? 
          new Date(`1970-01-01T${registro.hora_salida}`).toLocaleTimeString('es-HN', {
            hour: '2-digit', 
            minute: '2-digit'
          }) : null,
        horas_trabajadas: horasTrabajadas,
        fecha_formateada: new Date(registro.fecha + 'T00:00:00').toLocaleDateString('es-HN', {
          day: '2-digit',
          month: '2-digit', 
          year: 'numeric'
        }),
        estado_asistencia: registro.estadoAsistencia?.nombre || 'presente',
        observaciones: registro.observaciones
      };
    });
    
    res.status(200).json({
      msg: "Registros de asistencia obtenidos correctamente",
      data: registrosConHoras,
      total: registros.count,
      pagination: {
        total: registros.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(registros.count / parseInt(limit))
      }
    });
    
  } catch (error) {
    console.error("Error al obtener mis registros de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener estadísticas del empleado para el dashboard
exports.obtenerEstadisticasEmpleado = async (req, res) => {
  try {
    const empleadoId = req.usuario.empleado_id;
    
    if (!empleadoId) {
      return res.status(400).json({
        msg: "Usuario sin empleado asociado"
      });
    }

    // Obtener mes y año actuales
    const fechaActual = new Date();
    const mesActual = fechaActual.getMonth() + 1; // getMonth() retorna 0-11
    const anioActual = fechaActual.getFullYear();
    
    // Calcular primer y último día del mes
    const primerDiaMes = new Date(anioActual, mesActual - 1, 1).toISOString().split('T')[0];
    const ultimoDiaMes = new Date(anioActual, mesActual, 0).toISOString().split('T')[0];
    
    // Obtener todos los registros del mes actual
    const registrosMes = await modeloRegistroAsistencia.findAll({
      where: {
        empleado_id: empleadoId,
        fecha: {
          [Op.between]: [primerDiaMes, ultimoDiaMes]
        },
        estado: "Activo"
      },
      order: [["fecha", "ASC"]]
    });

    // Calcular estadísticas
    const diasTrabajados = registrosMes.filter(registro => 
      registro.hora_entrada && registro.hora_salida
    ).length;

    // Calcular días hábiles del mes (lunes a viernes)
    let diasHabilesMes = 0;
    for (let dia = 1; dia <= new Date(anioActual, mesActual, 0).getDate(); dia++) {
      const fecha = new Date(anioActual, mesActual - 1, dia);
      const diaSemana = fecha.getDay();
      if (diaSemana >= 1 && diaSemana <= 5) { // Lunes a viernes
        diasHabilesMes++;
      }
    }

    // Calcular total de horas trabajadas
    const horasTrabajadas = registrosMes.reduce((total, registro) => {
      if (registro.horas_trabajadas) {
        return total + parseFloat(registro.horas_trabajadas);
      }
      return total;
    }, 0);

    // Calcular horas esperadas (8 horas por día hábil)
    const horasEsperadas = diasHabilesMes * 8;

    // Calcular llegadas tarde usando estado_id (2 = Tarde)
    const llegadasTarde = registrosMes.filter(registro => 
      registro.estado_id === 2
    ).length;

    // Calcular porcentaje de puntualidad
    const porcentajePuntualidad = diasTrabajados > 0 
      ? Math.round(((diasTrabajados - llegadasTarde) / diasTrabajados) * 100) 
      : 100;

    // Obtener registro de hoy
    const fechaHoy = obtenerFechaLocal();
    const registroHoy = await modeloRegistroAsistencia.findOne({
      where: {
        empleado_id: empleadoId,
        fecha: fechaHoy,
        estado: "Activo"
      }
    });

    res.status(200).json({
      msg: "Estadísticas obtenidas exitosamente",
      data: {
        // Estadísticas del mes
        monthStats: {
          diasTrabajados,
          diasHabiles: diasHabilesMes,
          horasTrabajadas: Math.round(horasTrabajadas * 100) / 100,
          horasEsperadas,
          llegadasTarde,
          porcentajePuntualidad
        },
        // Estado actual del día
        estadoHoy: {
          tieneRegistro: !!registroHoy,
          horaEntrada: registroHoy?.hora_entrada || null,
          horaSalida: registroHoy?.hora_salida || null,
          horasTrabajadasHoy: registroHoy?.horas_trabajadas || 0,
          puedeMarcarEntrada: !registroHoy,
          puedeMarcarSalida: registroHoy && registroHoy.hora_entrada && !registroHoy.hora_salida
        },
        // Resumen general
        resumen: {
          mesActual: fechaActual.toLocaleDateString("es-HN", { month: "long", year: "numeric" }),
          porcentajeAsistencia: Math.round((diasTrabajados / diasHabilesMes) * 100),
          promedioHorasDiarias: diasTrabajados > 0 ? Math.round((horasTrabajadas / diasTrabajados) * 100) / 100 : 0
        }
      }
    });

  } catch (error) {
    console.error("Error al obtener estadísticas del empleado:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};