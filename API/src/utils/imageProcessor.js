const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

// Crear directorio temporal si no existe
const tempDir = "uploads/temp";
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

// Convertir base64 a buffer y procesar imagen
const processBase64Image = async (base64String) => {
  try {
    // Remover prefijo data:image/jpeg;base64, si existe
    const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
    
    // Convertir a buffer
    const imageBuffer = Buffer.from(base64Data, 'base64');
    
    // Procesar con Sharp (redimensionar y optimizar)
    const processedBuffer = await sharp(imageBuffer)
      .resize(800, 800, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
      
    return processedBuffer;
  } catch (error) {
    throw new Error(`Error procesando imagen: ${error.message}`);
  }
};

// Guardar buffer como archivo temporal y devolver la ruta
const saveTemporaryImage = async (imageBuffer) => {
  const tempFileName = `${Date.now()}-${Math.round(Math.random() * 1E9)}.jpg`;
  const tempFilePath = path.join(tempDir, tempFileName);
  
  await sharp(imageBuffer).jpeg().toFile(tempFilePath);
  
  return tempFilePath;
};

// Eliminar archivo temporal
const deleteTemporaryFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

module.exports = {
  processBase64Image,
  saveTemporaryImage,
  deleteTemporaryFile
};