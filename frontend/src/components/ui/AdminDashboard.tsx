import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import { Badge } from "@/components/ui/shadcn/badge";
import { Avatar, AvatarFallback } from "@/components/ui/shadcn/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/shadcn/table";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "@/components/ui/shadcn/menubar";
import {
  Users,
  Clock,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  UserPlus,
  FileText,
  Download,
  Eye,
  CheckCircle,
  XCircle,
  Timer,
  Activity,
  Building,
  Loader2,
  BarChart3,
  Printer,
  Filter,
} from "lucide-react";
import { apiService } from "@/services/api";
import { storageService } from "@/services/storageService";
import { formatearFechaCorta } from "@/utils/dateUtils";
import logo from "@/assets/logo.png";

interface DashboardStats {
  empleadosTotal: number;
  empleadosPresentes: number;
  empleadosAusentes: number;
  empleadosTarde: number;
  departamentosActivos: number;
  porcentajeAsistenciaHoy: number;
  porcentajeAsistenciaMes: number;
}

interface EmpleadoResumen {
  id: number;
  nombres: string;
  apellidos: string;
  departamento: string;
  estado: "presente" | "ausente" | "tarde";
  horaEntrada?: string;
  iniciales: string;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [loadingEmployees, setLoadingEmployees] = useState(true);

  const [stats, setStats] = useState<DashboardStats>({
    empleadosTotal: 0,
    empleadosPresentes: 0,
    empleadosAusentes: 0,
    empleadosTarde: 0,
    departamentosActivos: 0,
    porcentajeAsistenciaHoy: 0,
    porcentajeAsistenciaMes: 0,
  });

  const [empleadosResumen, setEmpleadosResumen] = useState<EmpleadoResumen[]>(
    []
  );

  // Estado para el menú móvil simple
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Estado para filtrado de fechas
  const [fechaSeleccionada, setFechaSeleccionada] = useState(() => {
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = (ahora.getMonth() + 1).toString().padStart(2, '0');
    const dia = ahora.getDate().toString().padStart(2, '0');
    return `${año}-${mes}-${dia}`;
  });
  const [empleadosFiltrados, setEmpleadosFiltrados] = useState<
    EmpleadoResumen[]
  >([]);
  const [cargandoFiltro, setCargandoFiltro] = useState(false);

  // Actualizar reloj cada segundo
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Cargar estadísticas del dashboard
  const cargarEstadisticas = async () => {
    try {
      setLoading(true);
      const result = await apiService.obtenerEstadisticasDashboard();
      setStats(result.data);
    } catch (error) {
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  // Cargar resumen de empleados del día
  const cargarResumenEmpleados = async () => {
    try {
      setLoadingEmployees(true);
      const result = await apiService.obtenerResumenEmpleadosHoy();
      setEmpleadosResumen(result.data);
      setEmpleadosFiltrados(result.data); // Inicializar datos filtrados
    } catch (error) {
      setEmpleadosResumen([]);
      setEmpleadosFiltrados([]);
    } finally {
      setLoadingEmployees(false);
    }
  };

  // Cargar empleados por fecha específica
  const cargarEmpleadosPorFecha = async (fecha: string) => {
    try {
      setCargandoFiltro(true);
      const result = await apiService.obtenerResumenEmpleadosPorFecha(fecha);
      setEmpleadosFiltrados(result.data);
    } catch (error) {
      console.error("Error cargando empleados por fecha:", error);
      setEmpleadosFiltrados([]);
    } finally {
      setCargandoFiltro(false);
    }
  };

  // Función para imprimir la tabla
  const imprimirTabla = () => {
    const fechaFormateada = new Date(fechaSeleccionada).toLocaleDateString(
      "es-HN",
      {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }
    );

    const contenidoImprimir = `
      <html>
        <head>
          <title>Reporte de Asistencia - ${fechaFormateada}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #EC2028; }
            .subtitle { color: #666; margin: 10px 0; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            th { background-color: #f5f5f5; font-weight: bold; }
            .presente { color: #16a34a; font-weight: bold; }
            .tarde { color: #ca8a04; font-weight: bold; }
            .ausente { color: #dc2626; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
            @media print {
              body { margin: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">SISAP - Sistema de Asistencia</div>
            <div class="subtitle">Reporte de Asistencia</div>
            <div class="subtitle">${fechaFormateada}</div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Departamento</th>
                <th>Hora Entrada</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              ${
                empleadosFiltrados.length === 0
                  ? '<tr><td colspan="4" style="text-align: center; color: #666;">No hay registros para esta fecha</td></tr>'
                  : empleadosFiltrados
                      .map(
                        (empleado) => `
                  <tr>
                    <td>${empleado.nombres} ${empleado.apellidos}</td>
                    <td>${empleado.departamento}</td>
                    <td>${empleado.horaEntrada || "--:--"}</td>
                    <td class="${empleado.estado}">${
                          empleado.estado.charAt(0).toUpperCase() +
                          empleado.estado.slice(1)
                        }</td>
                  </tr>
                `
                      )
                      .join("")
              }
            </tbody>
          </table>
          
          <div class="footer">
            <p>Generado el ${new Date().toLocaleDateString(
              "es-HN"
            )} a las ${new Date().toLocaleTimeString("es-HN")}</p>
            <p>© 2025 SISAP - Sistema de Asistencia</p>
          </div>
        </body>
      </html>
    `;

    const ventanaImprimir = window.open("", "_blank");
    if (ventanaImprimir) {
      ventanaImprimir.document.write(contenidoImprimir);
      ventanaImprimir.document.close();
      ventanaImprimir.focus();
      ventanaImprimir.print();
    }
  };

  // Efecto para cargar datos cuando cambia la fecha
  useEffect(() => {
    if (fechaSeleccionada) {
      cargarEmpleadosPorFecha(fechaSeleccionada);
    }
  }, [fechaSeleccionada, empleadosResumen]);

  useEffect(() => {
    cargarEstadisticas();
    cargarResumenEmpleados();
  }, [navigate]);

  // Forzar logout al intentar navegar hacia atrás por seguridad
  useEffect(() => {
    const forceLogoutOnBack = () => {
      // Agregar entrada al historial para detectar navegación hacia atrás
      window.history.pushState(null, "", window.location.href);
    };

    // Ejecutar al montar el componente
    forceLogoutOnBack();

    // Listener para detectar navegacion hacia atras
    const handlePopState = (event: PopStateEvent) => {
      // Hacer logout completo cuando intenten navegar hacia atras usando storageService
      storageService.clearAll();

      // Redirigir al login con replace para limpiar historial
      navigate("/", { replace: true });
    };

    // Agregar listener
    window.addEventListener("popstate", handlePopState);

    // Cleanup
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [navigate]);

  const handleLogout = () => {
    // Limpiar autenticacion usando storageService
    storageService.clearAuth();
    navigate("/", { replace: true });
  };

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "presente":
        return <Badge className="bg-green-100 text-green-800">Presente</Badge>;
      case "tarde":
        return <Badge className="bg-yellow-100 text-yellow-800">Tarde</Badge>;
      case "ausente":
        return <Badge className="bg-red-100 text-red-800">Ausente</Badge>;
      default:
        return <Badge variant="secondary">Desconocido</Badge>;
    }
  };

  // Componente del menú móvil simple
  const MobileMenu = () => (
    <div className="relative md:hidden" ref={menuRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="relative"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {mobileMenuOpen && (
        <>
          {/* Overlay para cerrar el menú */}
          <div
            className="fixed inset-0 z-40 bg-black/20"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Menú desplegable */}
          <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border z-50 py-2">
            <div className="px-4 py-2 border-b">
              <h3 className="font-semibold text-gray-900">
                Panel de Administrador
              </h3>
              <p className="text-sm text-gray-500">Gestión del sistema</p>
            </div>

            <div className="py-2">
              <button
                className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Users className="h-4 w-4 mr-3" />
                Gestionar Empleados
              </button>

              {/* Reportes - Expandible en móvil */}
              <div className="border-l-2 border-gray-200 ml-4 mt-2">
                <p className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Gestión
                </p>

                <button
                  className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                  onClick={() => {
                    navigate("/admin/empleados");
                    setMobileMenuOpen(false);
                  }}
                >
                  <Users className="h-4 w-4 mr-3" />
                  Gestión de Empleados
                </button>

                <button
                  className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                  onClick={() => {
                    navigate("/admin/reportes/diario");
                    setMobileMenuOpen(false);
                  }}
                >
                  <FileText className="h-4 w-4 mr-3" />
                  Reportes
                </button>

                <p className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide mt-4">
                  Sistema
                </p>

                <button
                  className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                  onClick={() => {
                    navigate("/admin/configuracion");
                    setMobileMenuOpen(false);
                  }}
                >
                  <Settings className="h-4 w-4 mr-3" />
                  Configuración
                </button>
              </div>

              <hr className="my-2" />

              <button
                className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
              >
                <LogOut className="h-4 w-4 mr-3" />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-6">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-[#EC2028]" />
            <p className="text-gray-600">Cargando panel de administrador...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-4 md:px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 md:gap-4">
            <img src={logo} alt="SISAP" className="h-8 md:h-10 w-auto" />
            <div className="hidden sm:block">
              <h2 className="text-base md:text-lg font-semibold text-gray-800">
                Panel de Administrador
              </h2>
              <p className="text-xs md:text-sm text-gray-500">
                Sistema de Asistencia
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Reloj - Solo desktop */}
            <div className="hidden lg:flex flex-col items-end px-4 border-r">
              <p className="text-sm text-gray-500">
                {formatearFechaCorta(currentTime)}
              </p>
              <p className="text-lg font-semibold text-gray-800">
                {currentTime.toLocaleTimeString("es-HN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            </div>

            {/* Menu Desktop */}
            <div className="hidden md:block">
              <Menubar className="border-0">
                <MenubarMenu>
                  <MenubarTrigger className="cursor-pointer">
                    <Users className="h-4 w-4 mr-2" />
                    Empleados
                  </MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem onClick={() => navigate("/admin/empleados")}>
                      <Users className="h-4 w-4 mr-2" />
                      Gestión de Empleados
                    </MenubarItem>
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger
                    className="cursor-pointer"
                    onClick={() => navigate("/admin/reportes/diario")}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Reportes
                  </MenubarTrigger>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger
                    className="cursor-pointer"
                    onClick={() => navigate("/admin/configuracion")}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Configuración
                  </MenubarTrigger>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger 
                    className="cursor-pointer"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Cerrar Sesión
                  </MenubarTrigger>
                </MenubarMenu>
              </Menubar>
            </div>

            {/* Menu Móvil */}
            <MobileMenu />
          </div>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="p-4 md:p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Estadísticas principales */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Empleados Totales</p>
                    <p className="text-2xl font-bold">{stats.empleadosTotal}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Presentes Hoy</p>
                    <p className="text-2xl font-bold text-green-600">
                      {stats.empleadosPresentes}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Ausentes</p>
                    <p className="text-2xl font-bold text-red-600">
                      {stats.empleadosAusentes}
                    </p>
                  </div>
                  <XCircle className="h-8 w-8 text-red-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Llegadas Tarde</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {stats.empleadosTarde}
                    </p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-yellow-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Estadísticas adicionales */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Asistencia Hoy</p>
                    <p className="text-3xl font-bold">
                      {stats.porcentajeAsistenciaHoy}%
                    </p>
                  </div>
                  <Activity className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Asistencia del Mes</p>
                    <p className="text-3xl font-bold">
                      {stats.porcentajeAsistenciaMes}%
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Departamentos</p>
                    <p className="text-3xl font-bold">
                      {stats.departamentosActivos}
                    </p>
                  </div>
                  <Building className="h-8 w-8 text-indigo-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabla de empleados con filtros */}
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Estado de Empleados
                </CardTitle>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
                  {/* Selector de fecha */}
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <input
                      type="date"
                      value={fechaSeleccionada}
                      onChange={(e) => setFechaSeleccionada(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  {/* Botón de imprimir */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={imprimirTabla}
                    disabled={cargandoFiltro}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Imprimir
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="font-semibold">Empleado</TableHead>
                      <TableHead className="font-semibold">
                        Departamento
                      </TableHead>
                      <TableHead className="font-semibold">
                        Hora Entrada
                      </TableHead>
                      <TableHead className="font-semibold">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingEmployees || cargandoFiltro ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                          <p className="text-gray-500">
                            {cargandoFiltro
                              ? "Cargando datos de la fecha..."
                              : "Cargando empleados..."}
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : empleadosFiltrados.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8">
                          <p className="text-gray-500">
                            No hay registros de asistencia para la fecha
                            seleccionada
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      empleadosFiltrados.map((empleado) => (
                        <TableRow
                          key={empleado.id}
                          className="hover:bg-gray-50"
                        >
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-[#EC2028] text-white text-xs">
                                  {empleado.iniciales}
                                </AvatarFallback>
                              </Avatar>
                              {empleado.nombres} {empleado.apellidos}
                            </div>
                          </TableCell>
                          <TableCell>{empleado.departamento}</TableCell>
                          <TableCell>
                            {empleado.horaEntrada || "--:--"}
                          </TableCell>
                          <TableCell>
                            {getEstadoBadge(empleado.estado)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white border-t mt-8 py-4">
        <div className="text-center px-4 flex flex-col items-center">
          <div className="flex items-center gap-2 mb-2">
            <img src={logo} alt="SISAP" className="h-6 w-auto" />
            <span className="text-gray-500 text-sm font-medium">
              2025 - Panel de Administrador
            </span>
          </div>
          <p className="text-xs text-gray-400">
            © 2025 Todos los derechos reservados
          </p>
        </div>
      </div>
    </div>
  );
}
