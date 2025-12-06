const jwt = require('jsonwebtoken');
const modeloUsuario = require('../models/usuario');

// Este archivo contiene middleware para verificar tokens JWT y roles de usuario
// Middleware para verificar el token JWT

const verificarToken = async (req, res, next) => {
  try {
    // Obtener token del header Authorization
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({
        msg: 'Token no proporcionado'
      });
    }

    // Verificar formato Bearer token
    const token = authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({
        msg: 'Formato de token inválido'
      });
    }

    // Verificar y decodificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    
    // Verificar que el usuario existe y está activo
    const usuario = await modeloUsuario.findByPk(decoded.usuario_id);
    
    if (!usuario || usuario.estado !== 'Activo') {
      return res.status(401).json({
        msg: 'Token inválido o usuario inactivo'
      });
    }

    // Agregar información del usuario al request
    req.usuario = {
      id: usuario.id,
      correo: usuario.correo,
      rol: usuario.rol,
      empleado_id: decoded.empleado_id
    };

    next();
  } catch (error) {
    console.error('Error verificando token:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        msg: 'Token inválido'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        msg: 'Token expirado'
      });
    }

    return res.status(500).json({
      msg: 'Error interno del servidor'
    });
  }
};

// Middleware para verificar roles de usuario

const verificarRol = (roles) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        msg: 'Usuario no autenticado'
      });
    }

    if (!roles.includes(req.usuario.rol)) {
      return res.status(403).json({
        msg: 'No tienes permisos para acceder a este recurso'
      });
    }

    next();
  };
};

// Middleware para verificar tokens de registro temporal
const verificarTokenRegistro = (req, res, next) => {
  try {
    // Obtener token del header Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        msg: 'Token de registro no proporcionado'
      });
    }

    // Verificar formato Bearer token
    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        msg: 'Formato de token de registro inválido'
      });
    }

    // Verificar y decodificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey');

    // Verificar que es token de registro
    if (decoded.tipo !== 'registro') {
      return res.status(401).json({
        msg: 'Token no válido para registro'
      });
    }

    // Agregar datos del token a la request
    req.registrationData = {
      correo: decoded.correo
    };

    next();
  } catch (error) {
    console.error('Error verificando token de registro:', error);
    return res.status(401).json({
      msg: 'Token de registro inválido o expirado'
    });
  }
};

// Middleware para verificar tokens de recuperación de contraseña
const verificarTokenRecuperacion = (req, res, next) => {
  try {
    // Obtener token del header Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        msg: 'Token de recuperación no proporcionado'
      });
    }

    // Verificar formato Bearer token
    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        msg: 'Formato de token inválido'
      });
    }

    // Verificar y decodificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey');

    // Verificar que es token de recuperación
    if (decoded.tipo !== 'recuperacion-password') {
      return res.status(401).json({
        msg: 'Token no válido para recuperación de contraseña'
      });
    }

    // Agregar datos del token a la request
    req.recuperacionData = {
      correo: decoded.correo
    };

    next();
  } catch (error) {
    console.error('Error verificando token de recuperación:', error);

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        msg: 'El token de recuperación ha expirado. Solicita uno nuevo.'
      });
    }

    return res.status(401).json({
      msg: 'Token de recuperación inválido o expirado'
    });
  }
};

module.exports = {
  verificarToken,
  verificarRol,
  verificarTokenRegistro,
  verificarTokenRecuperacion
};