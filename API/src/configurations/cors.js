/**
 * Configuracion del CORS (Cross-Origin Resource Sharing)
 * Permite controlar el acceso a los recursos del servidor desde diferentes dominios
 */

const cors = {
  origin: "*", // Para produccion, se debe especificar el dominio permitido,ya que el * indica que se permiten todos
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

module.exports = cors;
