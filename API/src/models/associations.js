const Usuario = require("./usuario");
const Empleado = require("./empleado");
const Departamento = require("./departamento");
const Pais = require("./pais");
const Cargo = require("./cargo");
const LugarTrabajo = require("./lugaresTrabajo");
const Modalidad = require("./modalidadesTrabajo");
const ReconocimientoFacial = require("./reconocimientoFacial");
const RegistroAsistencia = require("./registrosAsistencia");
const EstadoAsistencia = require("./estadoAsistencia");
const MetodoAsistencia = require("./metodoAsistencia");

// Relaciones Usuario -> Empleado (1:1)
Usuario.hasOne(Empleado, {
  foreignKey: "usuario_id",
  as: "empleado",
});
Empleado.belongsTo(Usuario, {
  foreignKey: "usuario_id",
  as: "usuario",
});

// Relaciones Departamento -> Cargo (1:N)
Departamento.hasMany(Cargo, {
  foreignKey: "departamento_id",
  as: "cargo",
});
Cargo.belongsTo(Departamento, {
  foreignKey: "departamento_id",
  as: "departamento",
});

// Relaciones Cargo -> Empleado (1:N)
Cargo.hasMany(Empleado, {
  foreignKey: "cargo_id",
  as: "empleados",
});
Empleado.belongsTo(Cargo, {
  foreignKey: "cargo_id",
  as: "cargo",
});

// Relaciones Pais -> LugarTrabajo (1:N)
Pais.hasMany(LugarTrabajo, {
  foreignKey: "pais_id",
  as: "lugaresTrabajo",
});
LugarTrabajo.belongsTo(Pais, {
  foreignKey: "pais_id",
  as: "pais",
});

// Relaciones LugarTrabajo -> Empleado (1:N)
LugarTrabajo.hasMany(Empleado, {
  foreignKey: "lugar_trabajo_id",
  as: "empleados",
});
Empleado.belongsTo(LugarTrabajo, {
  foreignKey: "lugar_trabajo_id",
  as: "lugarTrabajo",
});

// Relaciones Modalidad -> Empleado (1:N)
Modalidad.hasMany(Empleado, {
  foreignKey: "modalidad_trabajo_id",
  as: "empleados",
});
Empleado.belongsTo(Modalidad, {
  foreignKey: "modalidad_trabajo_id",
  as: "modalidadTrabajo",
});

// Relaciones Empleado -> ReconocimientoFacial (1:N)
Empleado.hasMany(ReconocimientoFacial, {
  foreignKey: "empleado_id",
  as: "reconocimientosFaciales",
});
ReconocimientoFacial.belongsTo(Empleado, {
  foreignKey: "empleado_id",
  as: "empleado",
});

// Relaciones Empleado -> RegistroAsistencia (1:N)
Empleado.hasMany(RegistroAsistencia, {
  foreignKey: "empleado_id",
  as: "registrosAsistencia",
});
RegistroAsistencia.belongsTo(Empleado, {
  foreignKey: "empleado_id",
  as: "empleado",
});

// Relaciones EstadoAsistencia -> RegistroAsistencia (1:N)
EstadoAsistencia.hasMany(RegistroAsistencia, {
  foreignKey: "estado_id",
  as: "registrosAsistencia",
});
RegistroAsistencia.belongsTo(EstadoAsistencia, {
  foreignKey: "estado_id",
  as: "estadoAsistencia",
});

// Relaciones MetodoAsistencia -> RegistroAsistencia (1:N) para entrada
MetodoAsistencia.hasMany(RegistroAsistencia, {
  foreignKey: "metodo_entrada_id",
  as: "registrosEntrada",
});
RegistroAsistencia.belongsTo(MetodoAsistencia, {
  foreignKey: "metodo_entrada_id",
  as: "metodoEntrada",
});

// Relaciones MetodoAsistencia -> RegistroAsistencia (1:N) para salida
MetodoAsistencia.hasMany(RegistroAsistencia, {
  foreignKey: "metodo_salida_id",
  as: "registrosSalida",
});
RegistroAsistencia.belongsTo(MetodoAsistencia, {
  foreignKey: "metodo_salida_id",
  as: "metodoSalida",
});

// Exportar los modelos con sus asociaciones
module.exports = {
  Usuario,
  Empleado,
  Departamento,
  Pais,
  Cargo,
  LugarTrabajo,
  Modalidad,
  ReconocimientoFacial,
  RegistroAsistencia,
  EstadoAsistencia,
  MetodoAsistencia,
};
