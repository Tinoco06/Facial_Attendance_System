const { body, param } = require('express-validator');

// Validaciones para nombres (reutilizable)
const validarNombre = (campo = 'nombre', esOpcional = false) => {
  const validacion = body(campo)
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage(`El ${campo} debe tener entre 2 y 100 caracteres`)
    .matches(/^[a-zA-ZÀ-ÿ\u00f1\u00d1\s]+$/)
    .withMessage(`El ${campo} solo puede contener letras y espacios`)
    .custom((value) => {
      // No permitir solo espacios
      if (!value.replace(/\s/g, '')) {
        throw new Error(`El ${campo} no puede estar vacío o contener solo espacios`);
      }
      // No permitir espacios múltiples consecutivos
      if (/\s{2,}/.test(value)) {
        throw new Error(`El ${campo} no puede tener espacios múltiples consecutivos`);
      }
      return true;
    });
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para descripciones
const validarDescripcion = (campo = 'descripcion', esOpcional = true) => {
  const validacion = body(campo)
    .trim()
    .isLength({ max: 500 })
    .withMessage(`La ${campo} no puede exceder 500 caracteres`)
    .custom((value) => {
      if (value && !value.replace(/\s/g, '')) {
        throw new Error(`La ${campo} no puede contener solo espacios`);
      }
      return true;
    });
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para horas (formato HH:MM:SS)
const validarHora = (campo, esOpcional = false) => {
  const validacion = body(campo)
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
    .withMessage(`${campo} debe tener formato HH:MM:SS (ejemplo: 08:30:00)`);
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para números enteros positivos
const validarEnteroPositivo = (campo, min = 0, max = 999999, esOpcional = false) => {
  const validacion = body(campo)
    .isInt({ min, max })
    .withMessage(`${campo} debe ser un número entero entre ${min} y ${max}`)
    .toInt(); // Convierte automáticamente a número
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para booleanos
const validarBooleano = (campo, esOpcional = false) => {
  const validacion = body(campo)
    .isBoolean()
    .withMessage(`${campo} debe ser true o false`)
    .toBoolean(); // Convierte automáticamente a boolean
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para estados (Activo/Inactivo)
const validarEstado = (esOpcional = true) => {
  const validacion = body('estado')
    .isIn(['Activo', 'Inactivo'])
    .withMessage('El estado debe ser "Activo" o "Inactivo"');
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validación para IDs en parámetros
const validarIdParam = () => {
  return param('id')
    .isInt({ min: 1 })
    .withMessage('El ID debe ser un número entero positivo')
    .toInt();
};

// Validaciones para emails
const validarEmail = (campo = 'correo', esOpcional = false) => {
  const validacion = body(campo)
    .trim()
    .isEmail()
    .withMessage(`${campo} debe ser un email válido`)
    .isLength({ max: 255 })
    .withMessage(`${campo} no puede exceder 255 caracteres`);
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para contraseñas
const validarPassword = (campo = 'password', esOpcional = false) => {
  const validacion = body(campo)
    .isLength({ min: 12, max: 250 })
    .withMessage(`${campo} debe tener entre 12 y 250 caracteres`)
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
    .withMessage(`${campo} debe contener al menos: 1 minúscula, 1 mayúscula y 1 número`);
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para teléfonos
const validarTelefono = (campo = 'telefono', esOpcional = true) => {
  const validacion = body(campo)
    .trim()
    .matches(/^[\+]?[0-9\s\-\(\)]{7,20}$/)
    .withMessage(`${campo} debe tener un formato válido (7-20 caracteres, solo números, espacios, +, -, (), permitidos)`)
    .isLength({ max: 20 })
    .withMessage(`${campo} no puede exceder 20 caracteres`);
  
  return esOpcional ? validacion.optional() : validacion;
};

// Validaciones para roles
const validarRol = (campo = 'rol', esOpcional = true) => {
  const validacion = body(campo)
    .isIn(['Administrador', 'Usuario'])
    .withMessage(`${campo} debe ser 'Administrador' o 'Usuario'`);
  
  return esOpcional ? validacion.optional() : validacion;
};


// Validaciones para zonas horarias (formato IANA)
const validarZonaHoraria = (campo = 'zona_horaria', esOpcional = false) => {
  const validacion = body(campo)
    .trim()
    .matches(/^[A-Za-z_]+\/[A-Za-z_]+$/)
    .withMessage(`${campo} debe tener formato válido (Ej: America/Tegucigalpa)`)
    .isLength({ min: 5, max: 50 })
    .withMessage(`${campo} debe tener entre 5 y 50 caracteres`);
  
  return esOpcional ? validacion.optional() : validacion;
};

module.exports = {
  validarNombre,
  validarDescripcion,
  validarHora,
  validarEnteroPositivo,
  validarBooleano,
  validarEstado,
  validarIdParam,
  validarEmail,
  validarPassword,
  validarTelefono,
  validarRol,
  validarZonaHoraria
};