/**
 * 🔍 UTILIDADES DE VALIDACIÓN PARA FORMULARIOS
 * Funciones reutilizables para validar inputs del frontend
 * Basadas en las validaciones del backend (modelos Sequelize)
 */

// ============================================
// 📧 VALIDACIONES DE CORREO ELECTRÓNICO
// ============================================

export const validarEmail = (email: string): { valido: boolean; error?: string } => {
  if (!email || email.trim().length === 0) {
    return { valido: false, error: "El correo electrónico no puede estar vacío" };
  }

  if (email.length < 5 || email.length > 255) {
    return { valido: false, error: "El correo debe tener entre 5 y 255 caracteres" };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valido: false, error: "El formato del correo electrónico no es válido" };
  }

  return { valido: true };
};

// ============================================
// 🔐 VALIDACIONES DE CONTRASEÑA
// ============================================

export const validarPassword = (password: string): { valido: boolean; error?: string } => {
  if (!password || password.trim().length === 0) {
    return { valido: false, error: "La contraseña no puede estar vacía" };
  }

  if (password.length < 12 || password.length > 250) {
    return { valido: false, error: "La contraseña debe tener entre 12 y 250 caracteres" };
  }

  const tieneMayuscula = /[A-Z]/.test(password);
  if (!tieneMayuscula) {
    return { valido: false, error: "La contraseña debe contener al menos una letra mayúscula" };
  }

  const tieneMinuscula = /[a-z]/.test(password);
  if (!tieneMinuscula) {
    return { valido: false, error: "La contraseña debe contener al menos una letra minúscula" };
  }

  const tieneNumero = /[0-9]/.test(password);
  if (!tieneNumero) {
    return { valido: false, error: "La contraseña debe contener al menos un número" };
  }

  return { valido: true };
};

export const validarPasswordsCoinciden = (
  password: string,
  confirmPassword: string
): { valido: boolean; error?: string } => {
  if (password !== confirmPassword) {
    return { valido: false, error: "Las contraseñas no coinciden" };
  }
  return { valido: true };
};

// ============================================
// 👤 VALIDACIONES DE NOMBRES Y APELLIDOS
// ============================================

export const validarNombre = (nombre: string, campo: "nombres" | "apellidos"): { valido: boolean; error?: string } => {
  const nombreCampo = campo === "nombres" ? "Los nombres" : "Los apellidos";

  if (!nombre || nombre.trim().length === 0) {
    return { valido: false, error: `${nombreCampo} no pueden estar vacíos` };
  }

  if (nombre.trim().length < 2 || nombre.trim().length > 100) {
    return { valido: false, error: `${nombreCampo} deben tener entre 2 y 100 caracteres` };
  }

  const soloLetrasYEspacios = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;
  if (!soloLetrasYEspacios.test(nombre)) {
    return { valido: false, error: `${nombreCampo} solo pueden contener letras y espacios` };
  }

  if (nombre.trim().length === 0) {
    return { valido: false, error: `${nombreCampo} no pueden contener solo espacios` };
  }

  return { valido: true };
};

// ============================================
// 📱 VALIDACIONES DE TELÉFONO
// ============================================

export const validarTelefono = (telefono: string): { valido: boolean; error?: string } => {
  // El teléfono es opcional, así que si está vacío, es válido
  if (!telefono || telefono.trim().length === 0) {
    return { valido: true };
  }

  if (telefono.length < 8 || telefono.length > 15) {
    return { valido: false, error: "El teléfono debe tener entre 8 y 15 caracteres" };
  }

  const formatoTelefono = /^\+?[0-9\s\-()]+$/;
  if (!formatoTelefono.test(telefono)) {
    return {
      valido: false,
      error: "El formato del teléfono no es válido. Solo se permiten números, espacios, guiones, paréntesis y el signo +",
    };
  }

  return { valido: true };
};

// ============================================
// 🔢 VALIDACIONES DE IDs
// ============================================

export const validarID = (
  id: string | number,
  nombreCampo: string
): { valido: boolean; error?: string } => {
  if (!id || id === "" || id === "0") {
    return { valido: false, error: `Debe seleccionar ${nombreCampo}` };
  }

  const idNumero = typeof id === "string" ? parseInt(id) : id;

  if (isNaN(idNumero) || idNumero < 1) {
    return { valido: false, error: `${nombreCampo} debe ser un valor válido` };
  }

  return { valido: true };
};

// ============================================
// 📝 VALIDACIONES DE TEXTO GENÉRICO
// ============================================

export const validarTextoRequerido = (
  texto: string,
  nombreCampo: string,
  minLength: number = 1,
  maxLength: number = 255
): { valido: boolean; error?: string } => {
  if (!texto || texto.trim().length === 0) {
    return { valido: false, error: `${nombreCampo} no puede estar vacío` };
  }

  if (texto.trim().length < minLength) {
    return { valido: false, error: `${nombreCampo} debe tener al menos ${minLength} caracteres` };
  }

  if (texto.length > maxLength) {
    return { valido: false, error: `${nombreCampo} no puede exceder ${maxLength} caracteres` };
  }

  return { valido: true };
};

export const validarTextoOpcional = (
  texto: string,
  nombreCampo: string,
  minLength: number = 1,
  maxLength: number = 255
): { valido: boolean; error?: string } => {
  // Si está vacío, es válido (es opcional)
  if (!texto || texto.trim().length === 0) {
    return { valido: true };
  }

  if (texto.trim().length < minLength) {
    return { valido: false, error: `${nombreCampo} debe tener al menos ${minLength} caracteres` };
  }

  if (texto.length > maxLength) {
    return { valido: false, error: `${nombreCampo} no puede exceder ${maxLength} caracteres` };
  }

  return { valido: true };
};

// ============================================
// 🎯 VALIDACIÓN COMPLETA DE FORMULARIOS
// ============================================

/**
 * Interfaz para errores de formulario
 */
export interface ErroresFormulario {
  [campo: string]: string;
}

/**
 * Valida un formulario completo de registro de usuario
 */
export const validarFormularioRegistroUsuario = (datos: {
  email: string;
  confirmEmail: string;
  password: string;
  confirmPassword: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  cargo_id: string | number;
  lugar_trabajo_id: string | number;
  modalidad_trabajo_id: string | number;
}): { valido: boolean; errores: ErroresFormulario } => {
  const errores: ErroresFormulario = {};

  // Validar email
  const resultadoEmail = validarEmail(datos.email);
  if (!resultadoEmail.valido) {
    errores.email = resultadoEmail.error!;
  }

  // Validar confirmación de email
  if (datos.email !== datos.confirmEmail) {
    errores.confirmEmail = "Los correos electrónicos no coinciden";
  }

  // Validar password
  const resultadoPassword = validarPassword(datos.password);
  if (!resultadoPassword.valido) {
    errores.password = resultadoPassword.error!;
  }

  // Validar confirmación de password
  const resultadoConfirm = validarPasswordsCoinciden(datos.password, datos.confirmPassword);
  if (!resultadoConfirm.valido) {
    errores.confirmPassword = resultadoConfirm.error!;
  }

  // Validar nombres
  const resultadoNombres = validarNombre(datos.nombres, "nombres");
  if (!resultadoNombres.valido) {
    errores.nombres = resultadoNombres.error!;
  }

  // Validar apellidos
  const resultadoApellidos = validarNombre(datos.apellidos, "apellidos");
  if (!resultadoApellidos.valido) {
    errores.apellidos = resultadoApellidos.error!;
  }

  // Validar teléfono (opcional)
  if (datos.telefono) {
    const resultadoTelefono = validarTelefono(datos.telefono);
    if (!resultadoTelefono.valido) {
      errores.telefono = resultadoTelefono.error!;
    }
  }

  // Validar cargo_id
  const resultadoCargo = validarID(datos.cargo_id, "un cargo");
  if (!resultadoCargo.valido) {
    errores.cargo_id = resultadoCargo.error!;
  }

  // Validar lugar_trabajo_id
  const resultadoLugar = validarID(datos.lugar_trabajo_id, "un lugar de trabajo");
  if (!resultadoLugar.valido) {
    errores.lugar_trabajo_id = resultadoLugar.error!;
  }

  // Validar modalidad_trabajo_id
  const resultadoModalidad = validarID(datos.modalidad_trabajo_id, "una modalidad de trabajo");
  if (!resultadoModalidad.valido) {
    errores.modalidad_trabajo_id = resultadoModalidad.error!;
  }

  return {
    valido: Object.keys(errores).length === 0,
    errores,
  };
};

/**
 * Valida un formulario de edición de empleado (sin email ni password)
 */
export const validarFormularioEditarEmpleado = (datos: {
  nombres: string;
  apellidos: string;
  telefono?: string;
  cargo_id: string | number;
  lugar_trabajo_id: string | number;
  modalidad_trabajo_id: string | number;
}): { valido: boolean; errores: ErroresFormulario } => {
  const errores: ErroresFormulario = {};

  // Validar nombres
  const resultadoNombres = validarNombre(datos.nombres, "nombres");
  if (!resultadoNombres.valido) {
    errores.nombres = resultadoNombres.error!;
  }

  // Validar apellidos
  const resultadoApellidos = validarNombre(datos.apellidos, "apellidos");
  if (!resultadoApellidos.valido) {
    errores.apellidos = resultadoApellidos.error!;
  }

  // Validar teléfono (opcional)
  if (datos.telefono) {
    const resultadoTelefono = validarTelefono(datos.telefono);
    if (!resultadoTelefono.valido) {
      errores.telefono = resultadoTelefono.error!;
    }
  }

  // Validar cargo_id
  const resultadoCargo = validarID(datos.cargo_id, "un cargo");
  if (!resultadoCargo.valido) {
    errores.cargo_id = resultadoCargo.error!;
  }

  // Validar lugar_trabajo_id
  const resultadoLugar = validarID(datos.lugar_trabajo_id, "un lugar de trabajo");
  if (!resultadoLugar.valido) {
    errores.lugar_trabajo_id = resultadoLugar.error!;
  }

  // Validar modalidad_trabajo_id
  const resultadoModalidad = validarID(datos.modalidad_trabajo_id, "una modalidad de trabajo");
  if (!resultadoModalidad.valido) {
    errores.modalidad_trabajo_id = resultadoModalidad.error!;
  }

  return {
    valido: Object.keys(errores).length === 0,
    errores,
  };
};
