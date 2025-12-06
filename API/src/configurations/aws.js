require("dotenv").config();
const AWS = require("aws-sdk");

// Configurar AWS con las credenciales y la región generada en AWS console
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || "us-east-1",
});

// Creación de la instancia del servicio, determinar el nombre de la colección
const rekognition = new AWS.Rekognition();
const COLLECTION_ID = process.env.AWS_COLLECTION_ID || "sisap-faces-collection";

module.exports = {
  rekognition,
  COLLECTION_ID,
};
