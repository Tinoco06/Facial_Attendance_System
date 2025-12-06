const { rekognition, COLLECTION_ID } = require("../configurations/aws");

// Crear colección si no existe
const createCollectionIfNotExists = async () => {
  try {
    await rekognition
      .createCollection({ CollectionId: COLLECTION_ID })
      .promise();
  } catch (error) {
    if (error.code !== "ResourceAlreadyExistsException") {
      console.error("Error creando colección AWS:", error.message);
      throw error;
    }
  }
};

// Indexar rostro en AWS Rekognition
const indexFace = async (imageBuffer, employeeId) => {
  try {
    const indexResult = await rekognition
      .indexFaces({
        CollectionId: COLLECTION_ID,
        Image: { Bytes: imageBuffer },
        ExternalImageId: employeeId,
        MaxFaces: 1,
        QualityFilter: "AUTO",
        DetectionAttributes: ["DEFAULT"],
      })
      .promise();

    if (indexResult.FaceRecords.length === 0) {
      throw new Error("No se detectó ningún rostro válido en la imagen");
    }

    const faceRecord = indexResult.FaceRecords[0];
    return {
      faceId: faceRecord.Face.FaceId,
      confidence: faceRecord.FaceDetail?.Confidence || 100,
      boundingBox: faceRecord.Face.BoundingBox,
    };
  } catch (error) {
    throw new Error(`Error indexando rostro: ${error.message}`);
  }
};

// Buscar rostro en AWS Rekognition
const searchFace = async (imageBuffer) => {
  try {
    const searchResult = await rekognition
      .searchFacesByImage({
        CollectionId: COLLECTION_ID,
        Image: { Bytes: imageBuffer },
        MaxFaces: 1,
        FaceMatchThreshold: 75,
      })
      .promise();

    if (searchResult.FaceMatches.length === 0) {
      return null;
    }

    const match = searchResult.FaceMatches[0];

    return {
      employeeId: match.Face.ExternalImageId,
      confidence: match.Similarity,
      faceId: match.Face.FaceId,
    };
  } catch (error) {
    console.error("Error buscando rostro:", error.message);
    throw new Error(`Error buscando rostro: ${error.message}`);
  }
};

module.exports = {
  createCollectionIfNotExists,
  indexFace,
  searchFace,
};
