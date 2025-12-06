import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import { Badge } from "@/components/ui/shadcn/badge";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/shadcn/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/shadcn/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/shadcn/select";
// Componente AlertDialog no disponible, usaremos confirmación simple
import {
  ArrowLeft,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Eye,
  Users,
  UserCheck,
  UserX,
  Loader2,
  Mail,
  Phone,
  Building,
  MapPin,
  Briefcase,
  Home,
  Settings
} from "lucide-react";
import { apiService } from "@/services/api";
import { BackButton } from "@/components/common/BackButton";
import logo from "@/assets/logo.png";

// Interfaces
interface Empleado {
  id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono?: string;
  pin: string;
  rol: 'Usuario' | 'Administrador';
  estado: 'Activo' | 'Inactivo';
  departamento: string;
  cargo: string;
  pais: string;
  lugarTrabajo: string;
  modalidadTrabajo: string;
  iniciales: string;
  created_at: string;
  updated_at: string;
}

interface FormularioEmpleado {
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  password: string;
  rol: 'Usuario' | 'Administrador';
  cargo_id: string;
  lugar_trabajo_id: string;
  modalidad_trabajo_id: string;
}

interface OpcionesCatalogos {
  departamentos: Array<{id: number, nombre: string}>;
  cargos: Array<{id: number, nombre: string}>;
  paises: Array<{id: number, nombre: string}>;
  lugaresTrabajo: Array<{id: number, nombre: string}>;
  modalidadesTrabajo: Array<{id: number, nombre: string}>;
}

// Datos mock para desarrollo
const empleadosMock: Empleado[] = [
  {
    id: 1,
    nombres: "Juan Carlos",
    apellidos: "Pérez López",
    correo: "juan.perez@empresa.com",
    telefono: "+504 9876-5432",
    pin: "1234",
    rol: "Usuario",
    estado: "Activo",
    departamento: "Tecnología",
    cargo: "Desarrollador Senior",
    pais: "Honduras",
    lugarTrabajo: "Oficina Principal",
    modalidadTrabajo: "Presencial",
    iniciales: "JP",
    created_at: "2024-01-15T08:00:00Z",
    updated_at: "2024-01-15T08:00:00Z"
  },
  {
    id: 2,
    nombres: "María Elena",
    apellidos: "González Martínez",
    correo: "maria.gonzalez@empresa.com",
    telefono: "+504 8765-4321",
    pin: "5678",
    rol: "Usuario",
    estado: "Activo",
    departamento: "Recursos Humanos",
    cargo: "Analista de RRHH",
    pais: "Honduras",
    lugarTrabajo: "Oficina Principal",
    modalidadTrabajo: "Híbrido",
    iniciales: "MG",
    created_at: "2024-02-01T09:30:00Z",
    updated_at: "2024-02-01T09:30:00Z"
  },
  {
    id: 3,
    nombres: "Roberto",
    apellidos: "Castillo Hernández",
    correo: "roberto.castillo@empresa.com",
    telefono: "+504 7654-3210",
    pin: "9012",
    rol: "Administrador",
    estado: "Activo",
    departamento: "Administración",
    cargo: "Gerente General",
    pais: "Honduras",
    lugarTrabajo: "Oficina Principal",
    modalidadTrabajo: "Presencial",
    iniciales: "RC",
    created_at: "2023-12-01T07:00:00Z",
    updated_at: "2024-03-15T14:20:00Z"
  },
  {
    id: 4,
    nombres: "Ana Patricia",
    apellidos: "Morales Rivera",
    correo: "ana.morales@empresa.com",
    telefono: "+504 6543-2109",
    pin: "3456",
    rol: "Usuario",
    estado: "Inactivo",
    departamento: "Ventas",
    cargo: "Representante de Ventas",
    pais: "Honduras",
    lugarTrabajo: "Sucursal Norte",
    modalidadTrabajo: "Presencial",
    iniciales: "AM",
    created_at: "2024-03-10T10:15:00Z",
    updated_at: "2024-09-01T16:45:00Z"
  },
  {
    id: 5,
    nombres: "Carlos Eduardo",
    apellidos: "Jiménez Flores",
    correo: "carlos.jimenez@empresa.com",
    telefono: "+504 5432-1098",
    pin: "7890",
    rol: "Usuario",
    estado: "Activo",
    departamento: "Tecnología",
    cargo: "Desarrollador Junior",
    pais: "Honduras",
    lugarTrabajo: "Oficina Principal",
    modalidadTrabajo: "Remoto",
    iniciales: "CJ",
    created_at: "2024-06-20T11:00:00Z",
    updated_at: "2024-08-10T13:30:00Z"
  }
];

const catalogosMock: OpcionesCatalogos = {
  departamentos: [
    { id: 1, nombre: "Tecnología" },
    { id: 2, nombre: "Recursos Humanos" },
    { id: 3, nombre: "Administración" },
    { id: 4, nombre: "Ventas" },
    { id: 5, nombre: "Marketing" },
    { id: 6, nombre: "Contabilidad" }
  ],
  cargos: [
    { id: 1, nombre: "Desarrollador Senior" },
    { id: 2, nombre: "Desarrollador Junior" },
    { id: 3, nombre: "Analista de RRHH" },
    { id: 4, nombre: "Gerente General" },
    { id: 5, nombre: "Representante de Ventas" },
    { id: 6, nombre: "Contador" }
  ],
  paises: [
    { id: 1, nombre: "Honduras" },
    { id: 2, nombre: "Guatemala" },
    { id: 3, nombre: "El Salvador" }
  ],
  lugaresTrabajo: [
    { id: 1, nombre: "Oficina Principal" },
    { id: 2, nombre: "Sucursal Norte" },
    { id: 3, nombre: "Sucursal Sur" }
  ],
  modalidadesTrabajo: [
    { id: 1, nombre: "Presencial" },
    { id: 2, nombre: "Remoto" },
    { id: 3, nombre: "Híbrido" }
  ]
};

const formularioInicial: FormularioEmpleado = {
  nombres: "",
  apellidos: "",
  correo: "",
  telefono: "",
  password: "",
  rol: "Usuario",
  cargo_id: "",
  lugar_trabajo_id: "",
  modalidad_trabajo_id: ""
};

export default function GestionEmpleadosPage() {
  const navigate = useNavigate();
  
  // Estados principales
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [empleadosFiltrados, setEmpleadosFiltrados] = useState<Empleado[]>([]);
  const [catalogos, setCatalogos] = useState<OpcionesCatalogos>({
    departamentos: [],
    cargos: [],
    paises: [],
    lugaresTrabajo: [],
    modalidadesTrabajo: []
  });
  
  // Estados de UI
  const [cargando, setCargando] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState<Empleado | null>(null);
  
  // Estados para modales de confirmación
  const [modalConfirmacion, setModalConfirmacion] = useState(false);
  const [tipoAccion, setTipoAccion] = useState<'desactivar' | 'reactivar' | null>(null);
  const [empleadoAccion, setEmpleadoAccion] = useState<Empleado | null>(null);
  
  // Estados de filtros
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [filtroDepartamento, setFiltroDepartamento] = useState<string>("todos");
  
  // Estados del formulario
  const [formulario, setFormulario] = useState<FormularioEmpleado>(formularioInicial);
  const [erroresFormulario, setErroresFormulario] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  // Funciones para cargar datos de la API
  const cargarEmpleados = async () => {
    try {
      setCargando(true);
      const response = await apiService.obtenerEmpleados();
      
      if (response && response.data) {
        
        // Mapear los datos de la API al formato del frontend
        const empleadosMapeados = response.data.map((empleado: any) => ({
          id: empleado.id,
          nombres: empleado.nombres,
          apellidos: empleado.apellidos,
          correo: empleado.usuario?.correo || '',
          telefono: empleado.telefono || '',
          pin: empleado.usuario?.pin || '',
          rol: empleado.usuario?.rol || 'Usuario',
          estado: empleado.estado,
          departamento: empleado.cargo?.departamento?.nombre || 'Sin departamento',
          cargo: empleado.cargo?.nombre || 'Sin cargo',
          pais: empleado.lugarTrabajo?.pais?.nombre || 'Sin país',
          lugarTrabajo: empleado.lugarTrabajo?.nombre || 'Sin lugar',
          modalidadTrabajo: empleado.modalidadTrabajo?.nombre || 'Sin modalidad',
          iniciales: `${empleado.nombres.charAt(0)}${empleado.apellidos.charAt(0)}`.toUpperCase(),
          created_at: empleado.created_at,
          updated_at: empleado.updated_at
        }));
        
        setEmpleados(empleadosMapeados);
        
      } else {
        console.error('❌ Respuesta no válida de la API');
        setEmpleados([]);
      }
    } catch (error) {
      console.error('💥 Error cargando empleados:', error);
      alert(`Error cargando empleados: ${error.message}`);
      setEmpleados([]);
    } finally {
      setCargando(false);
    }
  };

  const cargarCatalogos = async () => {
    try {
      const response = await apiService.obtenerCatalogosEmpleados();
      
      if (response && response.data) {
        setCatalogos(response.data);
      }
    } catch (error) {
      console.error('Error cargando catálogos:', error);
      // Usar datos mock como fallback para catálogos
      setCatalogos(catalogosMock);
    }
  };

  // Efecto para cargar datos iniciales
  useEffect(() => {
    cargarEmpleados();
    cargarCatalogos();
  }, []);

  // Efecto para aplicar filtros
  useEffect(() => {
    let resultado = empleados;

    // Filtro por búsqueda
    if (busqueda.trim()) {
      const termino = busqueda.toLowerCase();
      resultado = resultado.filter(emp => 
        emp.nombres.toLowerCase().includes(termino) ||
        emp.apellidos.toLowerCase().includes(termino) ||
        emp.correo.toLowerCase().includes(termino) ||
        emp.departamento.toLowerCase().includes(termino)
      );
    }

    // Filtro por estado
    if (filtroEstado !== "todos") {
      resultado = resultado.filter(emp => emp.estado === filtroEstado);
    }

    // Filtro por departamento
    if (filtroDepartamento !== "todos") {
      resultado = resultado.filter(emp => emp.departamento === filtroDepartamento);
    }

    setEmpleadosFiltrados(resultado);
  }, [empleados, busqueda, filtroEstado, filtroDepartamento]);

  // Funciones de manejo de formulario
  const abrirModalCrear = () => {
    setModoEdicion(false);
    setEmpleadoSeleccionado(null);
    setFormulario(formularioInicial);
    setErroresFormulario({});
    setModalAbierto(true);
  };

  const abrirModalEditar = (empleado: Empleado) => {
    setModoEdicion(true);
    setEmpleadoSeleccionado(empleado);
    
    // Mapear datos del empleado al formulario
    setFormulario({
      nombres: empleado.nombres,
      apellidos: empleado.apellidos,
      correo: empleado.correo,
      telefono: empleado.telefono || "",
      password: "", // No prellenar la contraseña
      rol: empleado.rol,
      cargo_id: catalogos.cargos.find(c => c.nombre === empleado.cargo)?.id.toString() || "",
      lugar_trabajo_id: catalogos.lugaresTrabajo.find(l => l.nombre === empleado.lugarTrabajo)?.id.toString() || "",
      modalidad_trabajo_id: catalogos.modalidadesTrabajo.find(m => m.nombre === empleado.modalidadTrabajo)?.id.toString() || ""
    });
    
    setErroresFormulario({});
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setModoEdicion(false);
    setEmpleadoSeleccionado(null);
    setFormulario(formularioInicial);
    setErroresFormulario({});
  };

  const validarFormulario = (): boolean => {
    const errores: Record<string, string> = {};

    if (!formulario.nombres.trim()) errores.nombres = "Los nombres son requeridos";
    if (!formulario.apellidos.trim()) errores.apellidos = "Los apellidos son requeridos";
    if (!formulario.correo.trim()) errores.correo = "El correo es requerido";
    if (!modoEdicion && !formulario.password.trim()) errores.password = "La contraseña es requerida";
    if (!formulario.cargo_id) errores.cargo_id = "El cargo es requerido";
    if (!formulario.lugar_trabajo_id) errores.lugar_trabajo_id = "El lugar de trabajo es requerido";
    if (!formulario.modalidad_trabajo_id) errores.modalidad_trabajo_id = "La modalidad es requerida";

    // Validaciones específicas
    if (formulario.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.correo)) {
      errores.correo = "El correo no tiene un formato válido";
    }

    if (!modoEdicion && formulario.password && formulario.password.length < 8) {
      errores.password = "La contraseña debe tener al menos 8 caracteres";
    }

    setErroresFormulario(errores);
    return Object.keys(errores).length === 0;
  };

  const guardarEmpleado = async () => {
    if (!validarFormulario()) return;

    setGuardando(true);
    
    try {
      if (modoEdicion && empleadoSeleccionado) {
        // Actualizar empleado existente
        const datosActualizacion = {
          nombres: formulario.nombres,
          apellidos: formulario.apellidos,
          telefono: formulario.telefono,
          cargo_id: parseInt(formulario.cargo_id),
          lugar_trabajo_id: parseInt(formulario.lugar_trabajo_id),
          modalidad_trabajo_id: parseInt(formulario.modalidad_trabajo_id),
          estado: 'Activo'
        };

        const response = await apiService.actualizarEmpleado(empleadoSeleccionado.id, datosActualizacion);
        
        if (response && response.data) {
          // Recargar la lista de empleados para obtener los datos actualizados
          await cargarEmpleados();
        } else {
          throw new Error('Error actualizando empleado');
        }
      } else {
        // Crear nuevo empleado completo (usuario + empleado)
        const datosCompletos = {
          // Datos de usuario
          correo: formulario.correo,
          password: formulario.password,
          rol: formulario.rol,

          // Datos de empleado
          nombres: formulario.nombres,
          apellidos: formulario.apellidos,
          telefono: formulario.telefono || undefined,
          cargo_id: parseInt(formulario.cargo_id),
          lugar_trabajo_id: parseInt(formulario.lugar_trabajo_id),
          modalidad_trabajo_id: parseInt(formulario.modalidad_trabajo_id)
        };

        const response = await apiService.crearEmpleadoCompleto(datosCompletos);
        
        if (response && response.data) {
          // Recargar la lista de empleados para incluir el nuevo empleado
          await cargarEmpleados();
        } else {
          throw new Error('Error creando empleado');
        }
      }

      cerrarModal();
    } catch (error) {
      console.error("Error guardando empleado:", error);
    } finally {
      setGuardando(false);
    }
  };

  const eliminarEmpleado = async (empleado: Empleado) => {
    setCargando(true);
    
    try {
      const response = await apiService.eliminarEmpleado(empleado.id);
      
      if (response && response.data) {
        // Recargar la lista de empleados para reflejar el cambio
        await cargarEmpleados();
      } else {
        throw new Error('Error eliminando empleado');
      }
    } catch (error) {
      console.error("Error eliminando empleado:", error);
    } finally {
      setCargando(false);
    }
  };

  const reactivarEmpleado = async (empleado: Empleado) => {
    setCargando(true);
    
    try {
      const response = await apiService.actualizarEmpleado(empleado.id, { estado: 'Activo' });
      
      if (response && response.data) {
        // Recargar la lista de empleados para reflejar el cambio
        await cargarEmpleados();
      } else {
        throw new Error('Error reactivando empleado');
      }
    } catch (error) {
      console.error("Error reactivando empleado:", error);
    } finally {
      setCargando(false);
    }
  };

  // Funciones para abrir modales de confirmación
  const abrirConfirmacionDesactivar = (empleado: Empleado) => {
    setEmpleadoAccion(empleado);
    setTipoAccion('desactivar');
    setModalConfirmacion(true);
  };

  const abrirConfirmacionReactivar = (empleado: Empleado) => {
    setEmpleadoAccion(empleado);
    setTipoAccion('reactivar');
    setModalConfirmacion(true);
  };

  const confirmarAccion = async () => {
    if (!empleadoAccion || !tipoAccion) return;

    if (tipoAccion === 'desactivar') {
      await eliminarEmpleado(empleadoAccion);
    } else {
      await reactivarEmpleado(empleadoAccion);
    }

    setModalConfirmacion(false);
    setEmpleadoAccion(null);
    setTipoAccion(null);
  };

  const cancelarAccion = () => {
    setModalConfirmacion(false);
    setEmpleadoAccion(null);
    setTipoAccion(null);
  };

  const limpiarFiltros = () => {
    setBusqueda("");
    setFiltroEstado("todos");
    setFiltroDepartamento("todos");
  };

  // Estadísticas
  const totalEmpleados = empleados.length;
  const empleadosActivos = empleados.filter(emp => emp.estado === "Activo").length;
  const empleadosInactivos = empleados.filter(emp => emp.estado === "Inactivo").length;
  const administradores = empleados.filter(emp => emp.rol === "Administrador").length;
  


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-4">
              <img src={logo} alt="Logo SISAP" className="h-12 w-auto flex-shrink-0" />
              <div className="flex-1">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                  Gestión de Empleados
                </h1>
                <p className="text-gray-600">
                  Administración completa de empleados y usuarios del sistema
                </p>
              </div>
              <BackButton to="/admin" />
            </div>
          </CardContent>
        </Card>

        {/* Estadísticas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Users className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-gray-600">Total</span>
              </div>
              <p className="text-2xl font-bold text-blue-600">{totalEmpleados}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <UserCheck className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium text-gray-600">Activos</span>
              </div>
              <p className="text-2xl font-bold text-green-600">{empleadosActivos}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <UserX className="h-5 w-5 text-red-600" />
                <span className="text-sm font-medium text-gray-600">Inactivos</span>
              </div>
              <p className="text-2xl font-bold text-red-600">{empleadosInactivos}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Settings className="h-5 w-5 text-purple-600" />
                <span className="text-sm font-medium text-gray-600">Admins</span>
              </div>
              <p className="text-2xl font-bold text-purple-600">{administradores}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filtros y Acciones */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Búsqueda */}
              <div className="flex-1">
                <Label htmlFor="busqueda">Buscar empleados</Label>
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="busqueda"
                    placeholder="Buscar por nombre, correo, departamento..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Filtros */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:w-96">
                <div>
                  <Label>Estado</Label>
                  <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="Activo">Activos</SelectItem>
                      <SelectItem value="Inactivo">Inactivos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Departamento</Label>
                  <Select value={filtroDepartamento} onValueChange={setFiltroDepartamento}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Depto." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      {catalogos.departamentos.map(dept => (
                        <SelectItem key={dept.id} value={dept.nombre}>
                          {dept.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

              </div>

              {/* Acciones */}
              <div className="flex flex-col gap-2 lg:flex-row lg:items-end">
                <Button
                  variant="outline"
                  onClick={limpiarFiltros}
                  className="flex items-center justify-center gap-2 w-full lg:w-auto"
                >
                  <Filter className="h-4 w-4" />
                  Limpiar Filtros
                </Button>
                
                {/* <Button
                  onClick={abrirModalCrear}
                  className="flex items-center justify-center gap-2 bg-[#EC2028] hover:bg-[#d91b24] w-full lg:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  Nuevo Empleado
                </Button> */}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabla de Empleados */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Empleados ({empleadosFiltrados.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {cargando ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-[#EC2028]" />
                <span className="ml-2">Cargando empleados...</span>
              </div>
            ) : empleadosFiltrados.length === 0 ? (
              <div className="text-center p-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">No hay empleados para mostrar</p>
                <p className="text-sm text-gray-500">
                  {busqueda || filtroEstado !== "todos" || filtroDepartamento !== "todos" 
                    ? 'Intenta cambiar los filtros de búsqueda' 
                    : 'Aún no hay empleados registrados'
                  }
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Empleado</TableHead>
                      <TableHead>Contacto</TableHead>
                      <TableHead>Departamento</TableHead>
                      <TableHead>País</TableHead>
                      <TableHead>Modalidad</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Rol</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {empleadosFiltrados.map((empleado) => (
                      <TableRow key={empleado.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-10 h-10 bg-[#EC2028] text-white rounded-full font-semibold text-sm">
                              {empleado.iniciales}
                            </div>
                            <div>
                              <p className="font-medium">{empleado.nombres} {empleado.apellidos}</p>
                              <p className="text-sm text-gray-500">{empleado.correo}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-sm">
                              <Mail className="h-3 w-3 text-gray-400" />
                              {empleado.correo}
                            </div>
                            {empleado.telefono && (
                              <div className="flex items-center gap-1 text-sm text-gray-500">
                                <Phone className="h-3 w-3 text-gray-400" />
                                {empleado.telefono}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Building className="h-4 w-4 text-gray-400" />
                            {empleado.departamento}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4 text-gray-400" />
                            {empleado.pais}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Home className="h-4 w-4 text-gray-400" />
                            <Badge variant="outline" className="text-xs">
                              {empleado.modalidadTrabajo}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={empleado.estado === "Activo" ? "default" : "secondary"}
                            className={empleado.estado === "Activo" 
                              ? "bg-green-100 text-green-800" 
                              : "bg-gray-100 text-gray-800"
                            }
                          >
                            {empleado.estado}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={empleado.rol === "Administrador" ? "default" : "outline"}
                            className={empleado.rol === "Administrador" 
                              ? "bg-purple-100 text-purple-800" 
                              : ""
                            }
                          >
                            {empleado.rol}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => abrirModalEditar(empleado)}
                              title="Editar empleado"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            
                            {empleado.estado === "Activo" ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Desactivar empleado"
                                onClick={() => abrirConfirmacionDesactivar(empleado)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Reactivar empleado"
                                onClick={() => abrirConfirmacionReactivar(empleado)}
                              >
                                <UserCheck className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal Crear/Editar Empleado */}
        <Dialog open={modalAbierto} onOpenChange={setModalAbierto}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="pb-4">
              <DialogTitle className="text-2xl">
                {modoEdicion ? "Editar Empleado" : "Nuevo Empleado"}
              </DialogTitle>
              <DialogDescription className="text-base">
                {modoEdicion 
                  ? "Modifica los datos del empleado. Los campos marcados con * son obligatorios."
                  : "Completa la información para crear un nuevo empleado. Se creará automáticamente el usuario asociado."
                }
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-8">
              {/* Información Personal */}
              <div className="bg-gray-50 p-6 rounded-lg space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Información Personal
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="nombres" className="text-sm font-medium">Nombres *</Label>
                    <Input
                      id="nombres"
                      value={formulario.nombres}
                      onChange={(e) => setFormulario(prev => ({...prev, nombres: e.target.value}))}
                      className={erroresFormulario.nombres ? "border-red-500" : ""}
                      placeholder="Juan Carlos"
                    />
                    {erroresFormulario.nombres && (
                      <p className="text-red-500 text-sm">{erroresFormulario.nombres}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="apellidos" className="text-sm font-medium">Apellidos *</Label>
                    <Input
                      id="apellidos"
                      value={formulario.apellidos}
                      onChange={(e) => setFormulario(prev => ({...prev, apellidos: e.target.value}))}
                      className={erroresFormulario.apellidos ? "border-red-500" : ""}
                      placeholder="Pérez López"
                    />
                    {erroresFormulario.apellidos && (
                      <p className="text-red-500 text-sm">{erroresFormulario.apellidos}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="telefono" className="text-sm font-medium">Teléfono</Label>
                    <Input
                      id="telefono"
                      value={formulario.telefono}
                      onChange={(e) => setFormulario(prev => ({...prev, telefono: e.target.value}))}
                      placeholder="+504 9876-5432"
                    />
                  </div>
                </div>
              </div>

              {/* Información de Usuario */}
              <div className="bg-blue-50 p-6 rounded-lg space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Acceso al Sistema
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="correo" className="text-sm font-medium">Correo Electrónico *</Label>
                    <Input
                      id="correo"
                      type="email"
                      value={formulario.correo}
                      onChange={(e) => setFormulario(prev => ({...prev, correo: e.target.value}))}
                      className={erroresFormulario.correo ? "border-red-500" : ""}
                      placeholder="juan.perez@empresa.com"
                    />
                    {erroresFormulario.correo && (
                      <p className="text-red-500 text-sm">{erroresFormulario.correo}</p>
                    )}
                  </div>

                  {!modoEdicion && (
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="password" className="text-sm font-medium">Contraseña Temporal *</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formulario.password}
                        onChange={(e) => setFormulario(prev => ({...prev, password: e.target.value}))}
                        className={erroresFormulario.password ? "border-red-500" : ""}
                        placeholder="Mínimo 8 caracteres"
                      />
                      {erroresFormulario.password && (
                        <p className="text-red-500 text-sm">{erroresFormulario.password}</p>
                      )}
                    </div>
                  )}

                  
                  <div className="space-y-2">
                    <Label htmlFor="rol" className="text-sm font-medium">Rol del Sistema *</Label>
                    <Select 
                      value={formulario.rol} 
                      onValueChange={(value: 'Usuario' | 'Administrador') => 
                        setFormulario(prev => ({...prev, rol: value}))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Usuario">Usuario</SelectItem>
                        <SelectItem value="Administrador">Administrador</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">Los administradores tienen acceso completo al sistema</p>
                  </div>
                </div>
              </div>

              {/* Información Laboral */}
              <div className="bg-green-50 p-6 rounded-lg space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Información Laboral
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="cargo_id" className="text-sm font-medium">Cargo *</Label>
                    <Select
                      value={formulario.cargo_id}
                      onValueChange={(value) => setFormulario(prev => ({...prev, cargo_id: value}))}
                    >
                      <SelectTrigger className={erroresFormulario.cargo_id ? "border-red-500" : ""}>
                        <SelectValue placeholder="Seleccionar cargo" />
                      </SelectTrigger>
                      <SelectContent>
                        {catalogos.cargos.map(cargo => (
                          <SelectItem key={cargo.id} value={cargo.id.toString()}>
                            {cargo.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresFormulario.cargo_id && (
                      <p className="text-red-500 text-sm">{erroresFormulario.cargo_id}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lugar_trabajo_id" className="text-sm font-medium">Lugar de Trabajo *</Label>
                    <Select
                      value={formulario.lugar_trabajo_id}
                      onValueChange={(value) => setFormulario(prev => ({...prev, lugar_trabajo_id: value}))}
                    >
                      <SelectTrigger className={erroresFormulario.lugar_trabajo_id ? "border-red-500" : ""}>
                        <SelectValue placeholder="Seleccionar lugar" />
                      </SelectTrigger>
                      <SelectContent>
                        {catalogos.lugaresTrabajo.map(lugar => (
                          <SelectItem key={lugar.id} value={lugar.id.toString()}>
                            {lugar.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresFormulario.lugar_trabajo_id && (
                      <p className="text-red-500 text-sm">{erroresFormulario.lugar_trabajo_id}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="modalidad_trabajo_id" className="text-sm font-medium">Modalidad de Trabajo *</Label>
                    <Select
                      value={formulario.modalidad_trabajo_id}
                      onValueChange={(value) => setFormulario(prev => ({...prev, modalidad_trabajo_id: value}))}
                    >
                      <SelectTrigger className={erroresFormulario.modalidad_trabajo_id ? "border-red-500" : ""}>
                        <SelectValue placeholder="Seleccionar modalidad" />
                      </SelectTrigger>
                      <SelectContent>
                        {catalogos.modalidadesTrabajo.map(modalidad => (
                          <SelectItem key={modalidad.id} value={modalidad.id.toString()}>
                            {modalidad.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresFormulario.modalidad_trabajo_id && (
                      <p className="text-red-500 text-sm">{erroresFormulario.modalidad_trabajo_id}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-6 border-t bg-gray-50 rounded-b-lg -mx-6 -mb-6 px-6 pb-6">
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto sm:ml-auto">
                <Button 
                  variant="outline" 
                  onClick={cerrarModal}
                  className="w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={guardarEmpleado} 
                  disabled={guardando}
                  className="bg-[#EC2028] hover:bg-[#d91b24] w-full sm:w-auto"
                >
                  {guardando ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {modoEdicion ? "Actualizando..." : "Creando..."}
                    </>
                  ) : (
                    modoEdicion ? "Actualizar Empleado" : "Crear Empleado"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal de Confirmación Fancy */}
        <Dialog open={modalConfirmacion} onOpenChange={cancelarAccion}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader className="text-center pb-4">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
                {tipoAccion === 'desactivar' ? (
                  <div className="rounded-full bg-red-100 p-4">
                    <UserX className="h-8 w-8 text-red-600" />
                  </div>
                ) : (
                  <div className="rounded-full bg-green-100 p-4">
                    <UserCheck className="h-8 w-8 text-green-600" />
                  </div>
                )}
              </div>
              <DialogTitle className="text-xl">
                {tipoAccion === 'desactivar' ? 'Desactivar Empleado' : 'Reactivar Empleado'}
              </DialogTitle>
              <DialogDescription className="text-center text-gray-600 mt-2">
                {tipoAccion === 'desactivar' ? (
                  <>
                    ¿Está seguro que desea desactivar a{' '}
                    <span className="font-semibold text-gray-900">
                      {empleadoAccion?.nombres} {empleadoAccion?.apellidos}
                    </span>
                    ?
                    <br />
                    <span className="text-sm text-gray-500 mt-2 block">
                      El empleado no podrá acceder al sistema pero se mantendrá el historial de registros.
                    </span>
                  </>
                ) : (
                  <>
                    ¿Está seguro que desea reactivar a{' '}
                    <span className="font-semibold text-gray-900">
                      {empleadoAccion?.nombres} {empleadoAccion?.apellidos}
                    </span>
                    ?
                    <br />
                    <span className="text-sm text-gray-500 mt-2 block">
                      El empleado podrá volver a acceder al sistema normalmente.
                    </span>
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-center gap-3 pt-4">
              <Button
                variant="outline"
                onClick={cancelarAccion}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                onClick={confirmarAccion}
                className={`w-full sm:w-auto ${
                  tipoAccion === 'desactivar' 
                    ? 'bg-red-600 hover:bg-red-700 text-white' 
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
                disabled={cargando}
              >
                {cargando ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Procesando...
                  </>
                ) : (
                  tipoAccion === 'desactivar' ? 'Desactivar' : 'Reactivar'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Footer */}
        <div className="text-center text-sm text-gray-500 py-4">
          SISAP 2025 - Sistema Integral de Asistencia Personal
        </div>
      </div>
    </div>
  );
}