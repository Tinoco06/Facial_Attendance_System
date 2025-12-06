// Script para eliminar la colección antigua de AWS Rekognition
// EJECUTAR SOLO UNA VEZ si quieres limpiar la colección antigua

require("dotenv").config();
const AWS = require("aws-sdk");

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || "us-east-1",
});

const rekognition = new AWS.Rekognition();

async function eliminarColeccionAntigua() {
  const COLECCION_ANTIGUA = "empleados-empresa";

  try {
    console.log(`🗑️ Eliminando colección antigua: ${COLECCION_ANTIGUA}...`);

    await rekognition.deleteCollection({
      CollectionId: COLECCION_ANTIGUA
    }).promise();

    console.log(`✅ Colección "${COLECCION_ANTIGUA}" eliminada exitosamente`);
  } catch (error) {
    if (error.code === 'ResourceNotFoundException') {
      console.log(`ℹ️ La colección "${COLECCION_ANTIGUA}" no existe o ya fue eliminada`);
    } else {
      console.error(`❌ Error al eliminar colección:`, error.message);
    }
  }
}

eliminarColeccionAntigua();
