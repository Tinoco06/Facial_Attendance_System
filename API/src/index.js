require("dotenv").config();
const express = require("express");
const morgan = require("morgan");
const cors = require("cors");
const corsOptions = require("./configurations/cors");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("../swagger.json");
const usuarioRutas = require("./routes/rutasUsuarios"); //rutas de usuario
const departamentoRutas = require("./routes/rutasDepartamentos"); //rutas de departamentos
const paisesRutas = require("./routes/rutasPaises"); //rutas de paises
const modalidadTrabajoRutas = require("./routes/rutasModalidadTrabajo"); //rutas de modalidades de trabajo
const cargoRutas = require("./routes/rutasCargo"); //rutas de cargos
const empleadoRutas = require("./routes/rutasEmpleado"); //rutas de empleados
const reconocimientoFacialRutas = require("./routes/rutasReconocimientoFacial"); //rutas de reconocimiento facial
const lugareTrabajoRutas = require("./routes/rutasLugaresTrabajo"); //rutas de lugares de trabajo
const estadoAsistenciaRutas = require("./routes/rutasEstadoAsistencia"); //rutas de estados de asistencia
const metodoAsistenciaRutas = require("./routes/rutasMetodoAsistencia"); //rutas de métodos de asistencia
const registrosAsistenciaRutas = require("./routes/rutasRegistrosAsistencia"); //rutas de registros de asistencia
const adminRutas = require("./routes/rutasAdmin"); //rutas de administrador
const registroRutas = require("./routes/rutasRegistro"); //rutas de registro
const db = require("./configurations/db");
const models = require("./models/associations");
const { createCollectionIfNotExists } = require("./services/rekognitionService");

const app = express();
app.set("port", 3003);
app.use(morgan("dev"));
app.use(cors(corsOptions));

// Configurar límite de payload para imágenes base64
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: "API Gestión de Empleados - Documentación",
  swaggerOptions: {
    persistAuthorization: true
  }
}));

// Rutas principales
app.use("/", usuarioRutas); // monta las rutas en la raíz
app.use("/usuario", usuarioRutas); // monta las rutas de usuario

// Rutas de módulos
app.use("/departamento", departamentoRutas); // monta las rutas de departamentos
app.use("/pais", paisesRutas); // monta las rutas de países
app.use("/modalidad-trabajo", modalidadTrabajoRutas); // monta las rutas de modalidades de trabajo
app.use("/cargo", cargoRutas); // monta las rutas de cargos
app.use("/empleado", empleadoRutas); // monta las rutas de empleados
app.use("/reconocimiento-facial", reconocimientoFacialRutas); // monta las rutas de reconocimiento facial
app.use("/lugar-trabajo", lugareTrabajoRutas); // monta las rutas de lugares de trabajo
app.use("/estado-asistencia", estadoAsistenciaRutas); // monta las rutas de estados de asistencia
app.use("/metodo-asistencia", metodoAsistenciaRutas); // monta las rutas de métodos de asistencia
app.use("/registros-asistencia", registrosAsistenciaRutas); // monta las rutas de registros de asistencia
app.use("/admin", adminRutas); // monta las rutas de administrador
app.use("/registro", registroRutas); // monta las rutas de registro

db.sync()
  .then(async () => {
    console.log("Database synchronized");
    
    // Inicializar AWS Rekognition
    try {
      await createCollectionIfNotExists();
      console.log("AWS Rekognition initialized");
    } catch (error) {
      console.error("AWS Rekognition initialization failed:", error.message);
    }
    
    app.listen(app.get("port"), () => {
      console.log(`Server on port ${app.get("port")}`);
    });
  })
  .catch((error) => {
    console.error("Error synchronizing database:", error);
  });
