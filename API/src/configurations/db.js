const sequelize = require("sequelize");

//Configuracion de la base de datos junto a las credenciales
const db = new sequelize(
  process.env.db, //Nombre de la base de datos
  process.env.DB_USER, //usuario de la base de datos
  process.env.DB_PASSWORD, //password de la db
  {
    host: process.env.DB_HOST,
    dialect: "mysql",
    port: process.env.DB_PORT,
  }
);

module.exports = db;
