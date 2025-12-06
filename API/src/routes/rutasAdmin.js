//Rutas para el controlador de administrador
const { Router } = require("express");
const ruta = Router();

//Definir el controlador
const controladorAdmin = require("../controllers/controladorAdmin");
const { verificarToken, verificarRol } = require("../middleware/auth");

//Rutas de administrador (todas protegidas y solo para administradores)

// GET - Obtener estadísticas del dashboard
ruta.get("/dashboard/stats", [
  verificarToken,
  verificarRol(['Administrador'])
], controladorAdmin.obtenerEstadisticasDashboard);

// GET - Obtener resumen de empleados del día
ruta.get("/dashboard/empleados-hoy", [
  verificarToken,
  verificarRol(['Administrador'])
], controladorAdmin.obtenerResumenEmpleadosHoy);

// GET - Obtener resumen de empleados por fecha específica
ruta.get("/dashboard/empleados-fecha/:fecha", [
  verificarToken,
  verificarRol(['Administrador'])
], controladorAdmin.obtenerResumenEmpleadosPorFecha);

// GET - Obtener reporte de asistencia con rango de fechas
ruta.get("/reportes/asistencia", [
  verificarToken,
  verificarRol(['Administrador'])
], controladorAdmin.obtenerReporteAsistencia);

module.exports = ruta;