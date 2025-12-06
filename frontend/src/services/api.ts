const API_BASE_URL = "http://localhost:3003";

// Interfaces para respuestas de la API
interface ApiResponse<T> {
  msg: string;
  data: T[];
  total?: number;
}

// Interface para respuestas de un solo elemento
interface ApiSingleResponse<T> {
  msg: string;
  data: T;
}

class ApiService {
  private getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requireAuth = false
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> || {}),
      ...(requireAuth ? this.getAuthHeaders() : {})
    };

    const config: RequestInit = {
      headers,
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        // Si hay errores de validación, mostrarlos
        if (data.errores && Array.isArray(data.errores)) {
          const errorMessages = data.errores.map((err: any) => `${err.campo}: ${err.msj}`).join("\n");
          throw new Error(errorMessages);
        }

        throw new Error(data.msg || "Error en la petición");
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  async validarCorreo(correo: string): Promise<ApiSingleResponse<any>> {
    return this.request("/validar-correo", {
      method: "POST",
      body: JSON.stringify({ correo }),
    });
  }

  async iniciarRecuperacion(correo: string): Promise<ApiSingleResponse<any>> {
    return this.request("/recuperar-password", {
      method: "POST",
      body: JSON.stringify({ correo }),
    });
  }

  async verificarPin(
    correo: string,
    pin: string
  ): Promise<ApiSingleResponse<{ verificado: boolean }>> {
    return this.request("/verificar-pin", {
      method: "POST",
      body: JSON.stringify({ correo, pin }),
    });
  }

  async actualizarPassword(
    password: string,
    recuperacionToken: string
  ): Promise<ApiSingleResponse<any>> {
    return this.request("/actualizar-password", {
      method: "POST",
      body: JSON.stringify({ password }),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${recuperacionToken}`
      }
    });
  }

  async crearUsuario(
    correo: string,
    password: string,
    registrationToken: string
  ): Promise<ApiSingleResponse<any>> {
    return this.request("/usuario", {
      method: "POST",
      body: JSON.stringify({ correo, password }),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${registrationToken}`
      }
    });
  }

  async guardarEmpleado(
    usuario_id: number,
    nombres: string,
    apellidos: string,
    telefono: string,
    cargo_id: number,
    lugar_trabajo_id: number,
    modalidad_trabajo_id: number
  ): Promise<ApiSingleResponse<any>> {
    return this.request("/empleado/registro", {
      method: "POST",
      body: JSON.stringify({
        usuario_id,
        nombres,
        apellidos,
        telefono,
        cargo_id,
        lugar_trabajo_id,
        modalidad_trabajo_id,
      }),
    });
  }

  // Método único para obtener todos los datos de registro
  async obtenerDatosRegistro(): Promise<ApiSingleResponse<{
    paises: Array<{id: number, nombre: string}>;
    departamentos: Array<{id: number, nombre: string}>;
    cargos: Array<{id: number, nombre: string, departamento_id: number}>;
    modalidades: Array<{id: number, nombre: string}>;
    lugares: Array<{id: number, nombre: string, pais_id: number}>;
  }>> {
    return this.request("/registro/datos");
  }

  // ===== MÉTODOS CRUD PARA GESTIÓN DE CATÁLOGOS =====

  // DEPARTAMENTOS
  async crearDepartamento(nombre: string): Promise<ApiSingleResponse<any>> {
    return this.request("/departamento", {
      method: "POST",
      body: JSON.stringify({ nombre }),
    }, true);
  }

  async actualizarDepartamento(id: number, nombre: string): Promise<ApiSingleResponse<any>> {
    return this.request(`/departamento/${id}`, {
      method: "PUT", 
      body: JSON.stringify({ nombre }),
    }, true);
  }

  async eliminarDepartamento(id: number): Promise<ApiSingleResponse<any>> {
    return this.request(`/departamento/${id}`, {
      method: "PATCH",
    }, true);
  }

  // PAÍSES
  async crearPais(datos: { nombre: string, zona_horaria: string }): Promise<ApiSingleResponse<any>> {
    return this.request("/pais", {
      method: "POST",
      body: JSON.stringify(datos),
    }, true);
  }

  async actualizarPais(id: number, datos: { nombre?: string, zona_horaria?: string }): Promise<ApiSingleResponse<any>> {
    return this.request(`/pais/${id}`, {
      method: "PUT",
      body: JSON.stringify(datos),
    }, true);
  }

  async eliminarPais(id: number): Promise<ApiSingleResponse<any>> {
    return this.request(`/pais/${id}`, {
      method: "PATCH",
    }, true);
  }

  // CARGOS
  async crearCargo(nombre: string, departamento_id?: number, descripcion?: string): Promise<ApiSingleResponse<any>> {
    return this.request("/cargo", {
      method: "POST",
      body: JSON.stringify({ nombre, departamento_id, descripcion }),
    }, true);
  }

  async actualizarCargo(id: number, datos: { nombre?: string, departamento_id?: number, descripcion?: string }): Promise<ApiSingleResponse<any>> {
    return this.request(`/cargo/${id}`, {
      method: "PUT",
      body: JSON.stringify(datos),
    }, true);
  }

  async eliminarCargo(id: number): Promise<ApiSingleResponse<any>> {
    return this.request(`/cargo/${id}`, {
      method: "PATCH",
    }, true);
  }

  // LUGARES DE TRABAJO
  async crearLugarTrabajo(datos: { nombre: string, direccion?: string, pais_id?: number }): Promise<ApiSingleResponse<any>> {
    return this.request("/lugar-trabajo", {
      method: "POST",
      body: JSON.stringify(datos),
    }, true);
  }

  async actualizarLugarTrabajo(id: number, datos: { nombre?: string, direccion?: string, pais_id?: number }): Promise<ApiSingleResponse<any>> {
    return this.request(`/lugar-trabajo/${id}`, {
      method: "PUT",
      body: JSON.stringify(datos),
    }, true);
  }

  async eliminarLugarTrabajo(id: number): Promise<ApiSingleResponse<any>> {
    return this.request(`/lugar-trabajo/${id}`, {
      method: "PATCH",
    }, true);
  }

  // MODALIDADES DE TRABAJO
  async crearModalidadTrabajo(nombre: string, descripcion?: string): Promise<ApiSingleResponse<any>> {
    return this.request("/modalidad-trabajo", {
      method: "POST",
      body: JSON.stringify({ nombre, descripcion }),
    }, true);
  }

  async actualizarModalidadTrabajo(id: number, datos: { nombre?: string, descripcion?: string }): Promise<ApiSingleResponse<any>> {
    return this.request(`/modalidad-trabajo/${id}`, {
      method: "PUT",
      body: JSON.stringify(datos),
    }, true);
  }

  async eliminarModalidadTrabajo(id: number): Promise<ApiSingleResponse<any>> {
    return this.request(`/modalidad-trabajo/${id}`, {
      method: "PATCH",
    }, true);
  }

  // Métodos que ahora usan los datos del endpoint unificado (filtrados localmente)
  async obtenerCargosPorDepartamento(departamentoId: number): Promise<ApiResponse<any>> {
    const datosCompletos = await this.obtenerDatosRegistro();
    const cargosFiltrados = datosCompletos.data.cargos.filter(
      cargo => cargo.departamento_id === departamentoId
    );
    return {
      msg: "Cargos obtenidos correctamente",
      data: cargosFiltrados,
      total: cargosFiltrados.length
    };
  }

  async obtenerLugaresPorPais(paisId: number): Promise<ApiResponse<any>> {
    const datosCompletos = await this.obtenerDatosRegistro();
    const lugaresFiltrados = datosCompletos.data.lugares.filter(
      lugar => lugar.pais_id === paisId
    );
    return {
      msg: "Lugares de trabajo obtenidos correctamente",
      data: lugaresFiltrados,
      total: lugaresFiltrados.length
    };
  }

  async guardarReconocimientoFacial(
    empleado_id: number,
    imagen_base64: string
  ) {
    return this.request("/reconocimiento-facial", {
      method: "POST",
      body: JSON.stringify({
        empleado_id,
        imagen_base64,
      }),
    });
  }

  // ===== MÉTODOS DE AUTENTICACIÓN =====
  async login(correo: string, password: string): Promise<ApiSingleResponse<{
    token: string;
    usuario: {
      id: number;
      correo: string;
      rol: string;
      empleado?: any;
    };
  }>> {
    return this.request("/usuario/login", {
      method: "POST",
      body: JSON.stringify({ correo, password }),
    });
  }

  // ===== MÉTODOS DE EMPLEADOS =====
  async obtenerMiPerfil(): Promise<ApiSingleResponse<any>> {
    return this.request("/empleado/mi-perfil", {}, true);
  }

  async actualizarMiPerfil(datos: {
    nombres?: string;
    apellidos?: string;
    telefono?: string;
  }): Promise<ApiSingleResponse<any>> {
    return this.request("/empleado/mi-perfil", {
      method: "PUT",
      body: JSON.stringify(datos),
    }, true);
  }

  // ===== MÉTODOS DE ASISTENCIA =====
  async obtenerMisRegistros(limit = 10, offset = 0, fecha?: string): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    params.append('limit', limit.toString());
    params.append('offset', offset.toString());
    if (fecha) params.append('fecha', fecha);
    
    return this.request(`/registros-asistencia/mis-registros?${params.toString()}`, {}, true);
  }

  async verificarEstadoRegistro(fecha: string): Promise<ApiSingleResponse<any>> {
    return this.request(`/reconocimiento-facial/estado-registro?fecha=${fecha}`, {}, true);
  }

  async marcarAsistencia(imagen_base64: string): Promise<ApiSingleResponse<any>> {
    return this.request("/reconocimiento-facial/marcar-asistencia", {
      method: "POST",
      body: JSON.stringify({ imagen_base64 }),
    }, true);
  }

  // Métodos para marcaje de asistencia con PIN
  async solicitarPinAsistencia(): Promise<ApiSingleResponse<any>> {
    return this.request("/reconocimiento-facial/solicitar-pin-asistencia", {
      method: "POST",
    }, true);
  }

  async confirmarAsistenciaConPin(pin: string): Promise<ApiSingleResponse<any>> {
    return this.request("/reconocimiento-facial/confirmar-asistencia-pin", {
      method: "POST",
      body: JSON.stringify({ pin }),
    }, true);
  }

  // ===== MÉTODOS DE GESTIÓN DE EMPLEADOS =====
  async obtenerEmpleados(): Promise<ApiResponse<{
    id: number;
    nombres: string;
    apellidos: string;
    telefono?: string;
    estado: 'Activo' | 'Inactivo';
    usuario: {
      id: number;
      correo: string;
      pin: string;
      rol: 'Usuario' | 'Administrador';
    };
    departamento: {
      id: number;
      nombre: string;
    };
    cargo: {
      id: number;
      nombre: string;
    };
    pais: {
      id: number;
      nombre: string;
    };
    lugarTrabajo: {
      id: number;
      nombre: string;
    };
    modalidadTrabajo: {
      id: number;
      nombre: string;
    };
  }>> {
    return this.request("/empleado", {}, true);
  }

  async obtenerEmpleadoPorId(id: number): Promise<ApiSingleResponse<{
    id: number;
    nombres: string;
    apellidos: string;
    telefono?: string;
    estado: 'Activo' | 'Inactivo';
    usuario: {
      id: number;
      correo: string;
      pin: string;
      rol: 'Usuario' | 'Administrador';
    };
    departamento: {
      id: number;
      nombre: string;
    };
    cargo: {
      id: number;
      nombre: string;
    };
    pais: {
      id: number;
      nombre: string;
    };
    lugarTrabajo: {
      id: number;
      nombre: string;
    };
    modalidadTrabajo: {
      id: number;
      nombre: string;
    };
  }>> {
    return this.request(`/empleado/${id}`, {}, true);
  }

  async actualizarEmpleado(id: number, datos: {
    nombres?: string;
    apellidos?: string;
    telefono?: string;
    departamento_id?: number;
    pais_id?: number;
    cargo_id?: number;
    lugar_trabajo_id?: number;
    modalidad_trabajo_id?: number;
  }): Promise<ApiSingleResponse<any>> {
    return this.request(`/empleado/${id}`, {
      method: 'PUT',
      body: JSON.stringify(datos),
    }, true);
  }

  async eliminarEmpleado(id: number): Promise<ApiSingleResponse<any>> {
    return this.request(`/empleado/${id}`, {
      method: 'PATCH',
    }, true);
  }

  async crearEmpleadoCompleto(datos: {
    // Datos de usuario
    correo: string;
    password: string;
    rol?: 'Usuario' | 'Administrador';

    // Datos de empleado
    nombres: string;
    apellidos: string;
    telefono?: string;
    departamento_id: number;
    cargo_id: number;
    pais_id: number;
    lugar_trabajo_id: number;
    modalidad_trabajo_id: number;
  }): Promise<ApiSingleResponse<any>> {
    return this.request('/empleado/crear-completo', {
      method: 'POST',
      body: JSON.stringify(datos),
    }, true);
  }

  async obtenerCatalogosEmpleados(): Promise<ApiSingleResponse<{
    departamentos: Array<{id: number, nombre: string}>;
    cargos: Array<{id: number, nombre: string, departamento_id: number}>;
    paises: Array<{id: number, nombre: string}>;
    lugaresTrabajo: Array<{id: number, nombre: string, pais_id: number}>;
    modalidadesTrabajo: Array<{id: number, nombre: string}>;
  }>> {
    // Usar el endpoint público de registro que devuelve todos los catálogos
    const response = await this.obtenerDatosRegistro();

    return {
      msg: "Catálogos obtenidos correctamente",
      data: {
        departamentos: response.data.departamentos || [],
        cargos: response.data.cargos || [],
        paises: response.data.paises || [],
        lugaresTrabajo: response.data.lugares || [],
        modalidadesTrabajo: response.data.modalidades || []
      }
    };
  }

  // ===== MÉTODOS DE ADMINISTRADOR =====
  async obtenerEstadisticasDashboard(): Promise<ApiSingleResponse<{
    empleadosTotal: number;
    empleadosPresentes: number;
    empleadosAusentes: number;
    empleadosTarde: number;
    departamentosActivos: number;
    porcentajeAsistenciaHoy: number;
    porcentajeAsistenciaMes: number;
  }>> {
    return this.request("/admin/dashboard/stats", {}, true);
  }

  async obtenerResumenEmpleadosHoy(): Promise<ApiResponse<{
    id: number;
    nombres: string;
    apellidos: string;
    departamento: string;
    estado: 'presente' | 'ausente' | 'tarde';
    horaEntrada?: string;
    iniciales: string;
  }>> {
    return this.request("/admin/dashboard/empleados-hoy", {}, true);
  }

  async obtenerResumenEmpleadosPorFecha(fecha: string): Promise<ApiResponse<{
    id: number;
    nombres: string;
    apellidos: string;
    departamento: string;
    estado: 'presente' | 'ausente' | 'tarde';
    horaEntrada?: string;
    iniciales: string;
  }>> {
    return this.request(`/admin/dashboard/empleados-fecha/${fecha}`, {}, true);
  }

  async obtenerReporteAsistencia(params: {
    fecha_inicio: string;
    fecha_fin: string;
    departamento_id?: string;
    empleado_id?: string;
    tipo?: 'diario' | 'semanal' | 'mensual';
    page?: number;
    limit?: number;
  }): Promise<{
    msg: string;
    data: Array<{
      id: number;
      nombres: string;
      apellidos: string;
      iniciales: string;
      departamento: string;
      registros: Array<{
        fecha: string;
        horaEntrada?: string;
        horaSalida?: string;
        estado: 'presente' | 'ausente' | 'tarde';
      }>;
      estadisticas: {
        diasPresentes: number;
        diasTarde: number;
        diasAusentes: number;
      };
    }>;
    pagination: {
      currentPage: number;
      totalPages: number;
      totalRecords: number;
      recordsPerPage: number;
      hasNextPage: boolean;
      hasPrevPage: boolean;
      nextPage: number | null;
      prevPage: number | null;
    };
    filtros: {
      fecha_inicio: string;
      fecha_fin: string;
      departamento_id: string | null;
      empleado_id: string | null;
      tipo: string;
    };
  }> {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value.toString());
      }
    });
    
    return this.request(`/admin/reportes/asistencia?${queryParams.toString()}`, {}, true);
  }

  // Obtener estadísticas del empleado
  async obtenerEstadisticasEmpleado(): Promise<ApiSingleResponse<{
    monthStats: {
      diasTrabajados: number;
      diasHabiles: number;
      horasTrabajadas: number;
      horasEsperadas: number;
      llegadasTarde: number;
      porcentajePuntualidad: number;
    };
    estadoHoy: {
      tieneRegistro: boolean;
      horaEntrada: string | null;
      horaSalida: string | null;
      horasTrabajadasHoy: number;
      puedeMarcarEntrada: boolean;
      puedeMarcarSalida: boolean;
    };
    resumen: {
      mesActual: string;
      porcentajeAsistencia: number;
      promedioHorasDiarias: number;
    };
  }>> {
    return this.request('/registros-asistencia/estadisticas', {}, true);
  }
}

export const apiService = new ApiService();
