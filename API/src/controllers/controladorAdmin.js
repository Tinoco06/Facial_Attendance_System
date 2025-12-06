const modeloEmpleado = require("../models/empleado");
const modeloUsuario = require("../models/usuario");
const modeloRegistroAsistencia = require("../models/registrosAsistencia");
const modeloDepartamento = require("../models/departamento");
const { Op } = require("sequelize");
const { determinarEstadoAsistencia } = require("../utils/asistenciaHelpers");

// Obtener estadísticas generales para el dashboard admin
exports.obtenerEstadisticasDashboard = async (req, res) => {
  try {
    
    // Obtener fechas usando timezone local para evitar problemas
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = ahora.getMonth() + 1;
    const dia = ahora.getDate();
    const fechaHoy = `${año}-${mes.toString().padStart(2, '0')}-${dia.toString().padStart(2, '0')}`;
    
    const inicioMes = `${año}-${mes.toString().padStart(2, '0')}-01`;
    const ultimoDiaMes = new Date(año, mes, 0).getDate(); // Obtener último día del mes
    const finMes = `${año}-${mes.toString().padStart(2, '0')}-${ultimoDiaMes.toString().padStart(2, '0')}`;
    

    // Estadísticas básicas
    const [
      empleadosTotal,
      departamentosActivos,
      registrosHoy,
      registrosMes,
      empleadosActivos
    ] = await Promise.all([
      // Total de empleados activos (solo rol Usuario)
      modeloEmpleado.count({
        where: { estado: 'Activo' },
        include: [{
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        }]
      }),
      
      // Departamentos activos
      modeloDepartamento.count({
        where: { estado: 'Activo' }
      }),
      
      // Registros de hoy (solo empleados con rol Usuario)
      modeloRegistroAsistencia.findAll({
        where: {
          fecha: fechaHoy,
          estado: 'Activo'
        },
        include: [
          {
            model: modeloEmpleado,
            as: 'empleado',
            where: { estado: 'Activo' },
            attributes: ['id'],
            include: [{
              model: modeloUsuario,
              as: 'usuario',
              where: { rol: 'Usuario' },
              attributes: []
            }]
          }
        ]
      }),
      
      // Registros del mes (solo empleados con rol Usuario)
      modeloRegistroAsistencia.findAll({
        where: {
          fecha: {
            [Op.between]: [inicioMes, finMes]
          },
          estado: 'Activo'
        },
        include: [
          {
            model: modeloEmpleado,
            as: 'empleado',
            where: { estado: 'Activo' },
            attributes: ['id'],
            include: [{
              model: modeloUsuario,
              as: 'usuario',
              where: { rol: 'Usuario' },
              attributes: []
            }]
          }
        ]
      }),
      
      // Empleados activos con rol Usuario (para calcular ausentes)
      modeloEmpleado.findAll({
        where: { estado: 'Activo' },
        attributes: ['id'],
        include: [{
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        }]
      })
    ]);

    // Procesar datos de asistencia de hoy
    const empleadosConRegistroHoy = new Set();
    let empleadosTarde = 0;
    let empleadosPresentesATiempo = 0;

    registrosHoy.forEach(registro => {
      empleadosConRegistroHoy.add(registro.empleado.id);

      // Usar función centralizada para determinar estado
      if (registro.hora_entrada) {
        const estado = determinarEstadoAsistencia(registro.hora_entrada);
        if (estado === 'tarde') {
          empleadosTarde++;
        } else if (estado === 'presente') {
          empleadosPresentesATiempo++;
        }
      }
    });

    const empleadosPresentes = empleadosConRegistroHoy.size;
    const empleadosAusentes = empleadosActivos.length - empleadosPresentes;
    const porcentajeAsistenciaHoy = empleadosActivos.length > 0 ? 
      Math.round((empleadosPresentes / empleadosActivos.length) * 100) : 0;
    

    // Calcular asistencia del mes
    const diasLaborablesMes = calcularDiasLaborables(new Date().getFullYear(), new Date().getMonth());
    const registrosUnicos = new Set();
    registrosMes.forEach(registro => {
      registrosUnicos.add(`${registro.empleado.id}-${registro.fecha}`);
    });
    
    const asistenciasEsperadas = empleadosActivos.length * diasLaborablesMes;
    const porcentajeAsistenciaMes = asistenciasEsperadas > 0 ? 
      Math.round((registrosUnicos.size / asistenciasEsperadas) * 100) : 0;

    const estadisticas = {
      empleadosTotal,
      empleadosPresentes,
      empleadosAusentes,
      empleadosTarde,
      departamentosActivos,
      porcentajeAsistenciaHoy,
      porcentajeAsistenciaMes
    };


    res.status(200).json({
      msg: "Estadísticas obtenidas correctamente",
      data: estadisticas
    });

  } catch (error) {
    console.error("Error al obtener estadísticas del dashboard:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener resumen de empleados del día actual
exports.obtenerResumenEmpleadosHoy = async (req, res) => {
  try {
    
    // Obtener fecha usando timezone local para evitar problemas
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = (ahora.getMonth() + 1).toString().padStart(2, '0');
    const dia = ahora.getDate().toString().padStart(2, '0');
    const fechaHoy = `${año}-${mes}-${dia}`;
    

    // Obtener todos los empleados activos con rol Usuario y sus registros de hoy
    const empleados = await modeloEmpleado.findAll({
      where: { estado: 'Activo' },
      include: [
        {
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['nombre']
          }]
        },
        {
          model: modeloRegistroAsistencia,
          as: 'registrosAsistencia',
          where: {
            fecha: fechaHoy,
            estado: 'Activo'
          },
          required: false, // LEFT JOIN para incluir empleados sin registro
          attributes: ['hora_entrada', 'hora_salida']
        }
      ],
      attributes: ['id', 'nombres', 'apellidos'],
      order: [['nombres', 'ASC'], ['apellidos', 'ASC']],
      limit: 20 // Limitar a los primeros 20 para el dashboard
    });

    const resumen = empleados.map(empleado => {
      const registro = empleado.registrosAsistencia?.[0];
      let estado = 'ausente';
      let horaEntrada = null;

      if (registro?.hora_entrada) {
        horaEntrada = new Date(`1970-01-01T${registro.hora_entrada}`).toLocaleTimeString('es-HN', {
          hour: '2-digit',
          minute: '2-digit'
        });

        // Usar función centralizada para determinar estado
        estado = determinarEstadoAsistencia(registro.hora_entrada);
      }

      return {
        id: empleado.id,
        nombres: empleado.nombres,
        apellidos: empleado.apellidos,
        departamento: empleado.cargo?.departamento?.nombre || 'Sin departamento',
        estado: estado,
        horaEntrada: horaEntrada,
        iniciales: `${empleado.nombres.charAt(0)}${empleado.apellidos.charAt(0)}`
      };
    });


    res.status(200).json({
      msg: "Resumen de empleados obtenido correctamente",
      data: resumen
    });

  } catch (error) {
    console.error("Error al obtener resumen de empleados:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener resumen de empleados por fecha específica
exports.obtenerResumenEmpleadosPorFecha = async (req, res) => {
  try {
    const { fecha } = req.params;

    if (!fecha) {
      return res.status(400).json({
        msg: "La fecha es requerida"
      });
    }

    // Obtener todos los empleados activos con rol Usuario y sus registros de la fecha específica
    const empleados = await modeloEmpleado.findAll({
      where: { estado: 'Activo' },
      include: [
        {
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['nombre']
          }]
        },
        {
          model: modeloRegistroAsistencia,
          as: 'registrosAsistencia',
          where: { fecha: fecha },
          required: false, // LEFT JOIN para incluir empleados sin registro
          attributes: ['hora_entrada', 'hora_salida', 'fecha']
        }
      ],
      attributes: ['id', 'nombres', 'apellidos'],
      order: [['apellidos', 'ASC'], ['nombres', 'ASC']]
    });

    // Procesar datos para el frontend
    const resumen = empleados.map(empleado => {
      const registro = empleado.registrosAsistencia && empleado.registrosAsistencia.length > 0
        ? empleado.registrosAsistencia[0]
        : null;

      let estado = 'ausente';
      let horaEntrada = null;

      if (registro?.hora_entrada) {
        horaEntrada = registro.hora_entrada;

        // Usar función centralizada para determinar estado
        // La hora_salida NO afecta si estuvo presente o tarde
        estado = determinarEstadoAsistencia(registro.hora_entrada);
      }

      // Generar iniciales a partir del nombre y apellidos
      const iniciales = `${empleado.nombres.charAt(0)}${empleado.apellidos.charAt(0)}`.toUpperCase();

      return {
        id: empleado.id,
        nombres: empleado.nombres,
        apellidos: empleado.apellidos,
        iniciales: iniciales,
        departamento: empleado.cargo?.departamento?.nombre || 'Sin departamento',
        estado: estado,
        horaEntrada: horaEntrada
      };
    });


    res.status(200).json({
      msg: "Resumen de empleados obtenido correctamente",
      data: resumen,
      fecha: fecha
    });

  } catch (error) {
    console.error("Error al obtener resumen de empleados por fecha:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener reporte de asistencia con rango de fechas, filtros avanzados y paginación
exports.obtenerReporteAsistencia = async (req, res) => {
  try {
    const { 
      fecha_inicio, 
      fecha_fin, 
      departamento_id, 
      empleado_id,
      tipo = 'diario',
      page = 1,
      limit = 50
    } = req.query;

    // Validar y convertir parámetros de paginación
    const pageNumber = Math.max(1, parseInt(page) || 1);
    const limitNumber = Math.min(Math.max(1, parseInt(limit) || 50), 200); // Máximo 200 registros por página
    const offset = (pageNumber - 1) * limitNumber;


    if (!fecha_inicio || !fecha_fin) {
      return res.status(400).json({
        msg: "Las fechas de inicio y fin son requeridas"
      });
    }

    // Construir la consulta base
    let whereClause = {
      fecha: {
        [Op.between]: [fecha_inicio, fecha_fin]
      },
      estado: 'Activo'
    };

    // Incluir filtros de empleado (solo rol Usuario)
    let includeEmpleado = {
      model: modeloEmpleado,
      as: 'empleado',
      where: { estado: 'Activo' },
      attributes: ['id', 'nombres', 'apellidos'],
      include: [
        {
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['nombre'],
            where: departamento_id ? { id: departamento_id } : {}
          }]
        }
      ]
    };

    // Filtro específico de empleado
    if (empleado_id) {
      includeEmpleado.where.id = empleado_id;
    }

    // Obtener registros de asistencia
    const registrosAsistencia = await modeloRegistroAsistencia.findAll({
      where: whereClause,
      include: [includeEmpleado],
      attributes: ['fecha', 'hora_entrada', 'hora_salida'],
      order: [
        ['empleado', 'apellidos', 'ASC'],
        ['empleado', 'nombres', 'ASC'],
        ['fecha', 'ASC']
      ]
    });

    // Procesar datos según el tipo de reporte
    const reporteData = {};
    
    registrosAsistencia.forEach(registro => {
      const empleadoId = registro.empleado.id;
      const fecha = registro.fecha;
      
      if (!reporteData[empleadoId]) {
        reporteData[empleadoId] = {
          id: registro.empleado.id,
          nombres: registro.empleado.nombres,
          apellidos: registro.empleado.apellidos,
          iniciales: `${registro.empleado.nombres.charAt(0)}${registro.empleado.apellidos.charAt(0)}`.toUpperCase(),
          departamento: registro.empleado.cargo?.departamento?.nombre || 'Sin departamento',
          registros: [],
          estadisticas: {
            diasPresentes: 0,
            diasTarde: 0,
            diasAusentes: 0,
            diasLaborables: 0 // Se calculara al final
          }
        };
      }

      // Determinar estado usando helper centralizado para consistencia con dashboard
      // Usa HORA_LIMITE_ENTRADA desde constants.js (8:05 AM)
      const estado = registro.hora_entrada
        ? determinarEstadoAsistencia(registro.hora_entrada)
        : 'ausente';

      reporteData[empleadoId].registros.push({
        fecha: fecha,
        horaEntrada: registro.hora_entrada,
        horaSalida: registro.hora_salida,
        estado: estado
      });

      // Actualizar estadísticas
      if (estado === 'presente') {
        reporteData[empleadoId].estadisticas.diasPresentes++;
      } else if (estado === 'tarde') {
        reporteData[empleadoId].estadisticas.diasTarde++;
      }
    });

    // Convertir a array
    const empleadosReporte = Object.values(reporteData);

    // Siempre incluir empleados sin registros como ausentes
    const empleadosConRegistro = new Set(empleadosReporte.map(emp => emp.id));
    
    // Obtener total de empleados activos con rol Usuario (para calcular paginación)
    const totalEmpleados = await modeloEmpleado.count({
      where: {
        estado: 'Activo',
        ...(empleado_id ? { id: empleado_id } : {})
      },
      include: [
        {
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        },
        {
          association: 'cargo',
          attributes: [],
          include: [{
            association: 'departamento',
            attributes: [],
            where: departamento_id ? { id: departamento_id } : {}
          }]
        }
      ]
    });

    // Obtener todos los empleados activos con rol Usuario y paginación
    const todosEmpleados = await modeloEmpleado.findAll({
      where: {
        estado: 'Activo',
        ...(empleado_id ? { id: empleado_id } : {})
      },
      include: [
        {
          model: modeloUsuario,
          as: 'usuario',
          where: { rol: 'Usuario' },
          attributes: []
        },
        {
          association: 'cargo',
          attributes: ['id', 'nombre'],
          include: [{
            association: 'departamento',
            attributes: ['nombre'],
            where: departamento_id ? { id: departamento_id } : {}
          }]
        }
      ],
      attributes: ['id', 'nombres', 'apellidos'],
      order: [['apellidos', 'ASC'], ['nombres', 'ASC']],
      limit: limitNumber,
      offset: offset
    });

    // Calcular días laborables en el rango (lunes a viernes)
    const diasLaborables = calcularDiasLaborablesRango(fecha_inicio, fecha_fin);


    // Agregar empleados ausentes y calcular estadisticas finales
    todosEmpleados.forEach(empleado => {
      if (!empleadosConRegistro.has(empleado.id)) {
        // Empleado sin ningun registro en el periodo
        empleadosReporte.push({
          id: empleado.id,
          nombres: empleado.nombres,
          apellidos: empleado.apellidos,
          iniciales: `${empleado.nombres.charAt(0)}${empleado.apellidos.charAt(0)}`.toUpperCase(),
          departamento: empleado.cargo?.departamento?.nombre || 'Sin departamento',
          registros: [{
            fecha: fecha_inicio,
            horaEntrada: null,
            horaSalida: null,
            estado: 'ausente'
          }],
          estadisticas: {
            diasPresentes: 0,
            diasTarde: 0,
            diasAusentes: diasLaborables,
            diasLaborables: diasLaborables
          }
        });
      } else {
        // Calcular ausencias para empleados con registros parciales
        const empleadoExistente = empleadosReporte.find(emp => emp.id === empleado.id);
        if (empleadoExistente) {
          const diasTrabajados = empleadoExistente.estadisticas.diasPresentes + empleadoExistente.estadisticas.diasTarde;
          empleadoExistente.estadisticas.diasAusentes = Math.max(0, diasLaborables - diasTrabajados);
          empleadoExistente.estadisticas.diasLaborables = diasLaborables;
        }
      }
    });

    // Los empleados ya vienen ordenados por la consulta SQL
    
    // Calcular información de paginación
    const totalPages = Math.ceil(totalEmpleados / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPrevPage = pageNumber > 1;
    

    res.status(200).json({
      msg: "Reporte obtenido correctamente",
      data: empleadosReporte,
      filtros: {
        fecha_inicio,
        fecha_fin,
        departamento_id: departamento_id || null,
        empleado_id: empleado_id || null,
        tipo
      },
      pagination: {
        currentPage: pageNumber,
        totalPages: totalPages,
        totalRecords: totalEmpleados,
        recordsPerPage: limitNumber,
        hasNextPage: hasNextPage,
        hasPrevPage: hasPrevPage,
        nextPage: hasNextPage ? pageNumber + 1 : null,
        prevPage: hasPrevPage ? pageNumber - 1 : null
      }
    });

  } catch (error) {
    console.error("Error al obtener reporte de asistencia:", error);
    res.status(500).json({ 
      msg: "Error interno del servidor",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Función auxiliar para calcular días laborables en un rango
function calcularDiasLaborablesRango(fechaInicio, fechaFin) {
  try {
    const inicio = new Date(fechaInicio + 'T00:00:00');
    const fin = new Date(fechaFin + 'T00:00:00');
    
    // Validar fechas
    if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) {
      console.error('❌ [ERROR] Fechas inválidas en backend:', { fechaInicio, fechaFin });
      return 0;
    }
    
    // Asegurar que fecha inicio <= fecha fin
    const fechaIni = inicio <= fin ? inicio : fin;
    const fechaFinal = inicio <= fin ? fin : inicio;
    
    let diasLaborables = 0;
    const fechaActual = new Date(fechaIni);
    
    while (fechaActual <= fechaFinal) {
      const diaSemana = fechaActual.getDay();
      // Lunes (1) a Viernes (5) son días laborables
      if (diaSemana >= 1 && diaSemana <= 5) {
        diasLaborables++;
      }
      fechaActual.setDate(fechaActual.getDate() + 1);
    }
    
    return Math.max(0, diasLaborables);
  } catch (error) {
    console.error('❌ [ERROR] Error calculando días laborables en backend:', error);
    return 0;
  }
}

// Función auxiliar para calcular días laborables del mes (mantener compatibilidad)
function calcularDiasLaborables(año, mes) {
  const fecha = new Date(año, mes, 1);
  let diasLaborables = 0;
  
  while (fecha.getMonth() === mes) {
    const diaSemana = fecha.getDay();
    // Lunes (1) a Viernes (5) son días laborables
    if (diaSemana >= 1 && diaSemana <= 5) {
      diasLaborables++;
    }
    fecha.setDate(fecha.getDate() + 1);
  }
  
  return diasLaborables;
}