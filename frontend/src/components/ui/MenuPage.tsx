import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { storageService } from "@/services/storageService";

// Función para obtener la fecha local en formato YYYY-MM-DD
const obtenerFechaLocal = (): string => {
  const ahora = new Date();
  const año = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${año}-${mes}-${dia}`;
};

// Interfaz para el estado de asistencia de hoy
interface AsistenciaHoy {
  horaEntrada: string | null;
  horaSalida: string | null;
  tiempoTrabajado: string;
  estado: string;
}

// Tipos para los datos de asistencia
// Interfaz para los registros de asistencia
interface RegistroAsistenciaCompleto {
  id?: number;
  fecha: string;
  fecha_formateada: string;
  hora_entrada: string | null;
  hora_salida: string | null;
  horas_trabajadas: string;
  empleado_id: number;
  created_at?: string;
  updated_at?: string;
}

import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "@/components/ui/shadcn/menubar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/shadcn/table";
import { Badge } from "@/components/ui/shadcn/badge";
import { Progress } from "@/components/ui/shadcn/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/shadcn/avatar";
import {
  Clock,
  Calendar,
  Settings,
  LogOut,
  User,
  Briefcase,
  MapPin,
  Mail,
  Phone,
  CalendarDays,
  Activity,
  Coffee,
  Menu,
} from "lucide-react";
import { apiService } from "@/services/api";
import logo from "@/assets/logo.png";

function MenuPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Estado para simular si ya registró entrada hoy
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [registroCompleto, setRegistroCompleto] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Estado para datos del empleado
  const [userData, setUserData] = useState({
    nombre: "Cargando...",
    email: "",
    telefono: "",
    departamento: "",
    cargo: "",
    ubicacion: "",
    fechaIngreso: "",
    tipoContrato: "",
    avatar: null,
    iniciales: "",
  });
  const [cargandoDatos, setCargandoDatos] = useState(true);

  const [asistenciaHoy, setAsistenciaHoy] = useState<AsistenciaHoy>({
    horaEntrada: null,
    horaSalida: null,
    tiempoTrabajado: "0h 0m",
    estado: "No registrado",
  });

  const [attendanceData, setAttendanceData] = useState<
    RegistroAsistenciaCompleto[]
  >([]);

  // Función para calcular tiempo trabajado
  const calcularTiempoTrabajado = useCallback(
    (
      horaEntrada: string | null | undefined,
      horaSalida: string | null | undefined = null
    ): string => {
      if (!horaEntrada) return "0h 0m";

      const entrada = new Date(`1970-01-01T${horaEntrada}`);
      let salida: Date;

      if (horaSalida) {
        // Si hay hora de salida, usar esa hora
        salida = new Date(`1970-01-01T${horaSalida}`);
      } else {
        // Si no hay hora de salida, usar la hora actual del mismo día (1970-01-01)
        const ahora = new Date();
        salida = new Date(
          `1970-01-01T${ahora.getHours().toString().padStart(2, "0")}:${ahora
            .getMinutes()
            .toString()
            .padStart(2, "0")}:${ahora
            .getSeconds()
            .toString()
            .padStart(2, "0")}`
        );
      }

      const diferenciaMs = salida.getTime() - entrada.getTime();

      // Validar que la diferencia sea positiva
      if (diferenciaMs < 0) return "0h 0m";

      const horas = Math.floor(diferenciaMs / (1000 * 60 * 60));
      const minutos = Math.floor(
        (diferenciaMs % (1000 * 60 * 60)) / (1000 * 60)
      );

      return `${horas}h ${minutos}m`;
    },
    []
  );

  // Función para actualizar datos de asistencia
  const actualizarDatosAsistencia = useCallback(
    (registro: RegistroAsistenciaCompleto | null): void => {
      if (!registro) {
        setAsistenciaHoy({
          horaEntrada: null,
          horaSalida: null,
          tiempoTrabajado: "0h 0m",
          estado: "No registrado",
        });
        return;
      }

      const tiempoTrabajado = calcularTiempoTrabajado(
        registro.hora_entrada,
        registro.hora_salida
      );

      let estado = "No registrado";
      if (registro.hora_entrada && registro.hora_salida) {
        estado = "Completo";
      } else if (registro.hora_entrada) {
        estado = "Activo";
      }

      setAsistenciaHoy({
        horaEntrada: registro.hora_entrada ?? null,
        horaSalida: registro.hora_salida ?? null,
        tiempoTrabajado: tiempoTrabajado,
        estado: estado,
      });
    },
    [calcularTiempoTrabajado]
  );

  // Actualizar reloj cada segundo
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Actualizar tiempo trabajado cada minuto si está activo
  useEffect(() => {
    if (asistenciaHoy.horaEntrada && !asistenciaHoy.horaSalida) {
      const timer = setInterval(() => {
        const tiempoActualizado = calcularTiempoTrabajado(
          asistenciaHoy.horaEntrada,
          null
        );
        setAsistenciaHoy((prev) => ({
          ...prev,
          tiempoTrabajado: tiempoActualizado,
        }));
      }, 60000); // Actualizar cada minuto

      return () => clearInterval(timer);
    }
  }, [
    asistenciaHoy.horaEntrada,
    asistenciaHoy.horaSalida,
    calcularTiempoTrabajado,
  ]);

  // Verificar estado del registro al cargar la página
  useEffect(() => {
    const verificarEstadoRegistro = async () => {
      try {
        const fechaHoy = obtenerFechaLocal();
        const result = await apiService.verificarEstadoRegistro(fechaHoy);

        if (result.data.registro) {
          // Tiene registro hoy
          if (
            result.data.registro.hora_entrada &&
            !result.data.registro.hora_salida
          ) {
            // Solo tiene entrada - próximo es salida
            setHasCheckedIn(true);
            setRegistroCompleto(false);
          } else if (
            result.data.registro.hora_entrada &&
            result.data.registro.hora_salida
          ) {
            // Ya completó entrada y salida - registro completo
            setHasCheckedIn(false);
            setRegistroCompleto(true);
          } else {
            // No debería ocurrir, pero por defecto entrada
            setHasCheckedIn(false);
            setRegistroCompleto(false);
          }

          // Actualizar datos de asistencia
          actualizarDatosAsistencia(result.data.registro);
        } else {
          // No hay registro hoy - próximo es entrada
          setHasCheckedIn(false);
          setRegistroCompleto(false);
          actualizarDatosAsistencia(null);
        }
      } catch (error) {
        console.error("Error verificando estado del registro:", error);
        // Si hay error de autenticación, redirigir al login
        navigate("/");
      }
    };

    verificarEstadoRegistro();
  }, [actualizarDatosAsistencia, navigate]);

  // Refrescar estado cuando regrese de registrar asistencia
  useEffect(() => {
    if (location.state?.message) {
      // Si hay un mensaje de éxito, refrescar el estado
      const verificarEstadoRegistro = async () => {
        try {
          const fechaHoy = obtenerFechaLocal();
          const result = await apiService.verificarEstadoRegistro(fechaHoy);

          if (result.data.registro) {
            // Tiene registro hoy
            if (
              result.data.registro.hora_entrada &&
              !result.data.registro.hora_salida
            ) {
              // Solo tiene entrada - próximo es salida
              setHasCheckedIn(true);
              setRegistroCompleto(false);
            } else if (
              result.data.registro.hora_entrada &&
              result.data.registro.hora_salida
            ) {
              // Ya completó entrada y salida
              setHasCheckedIn(false);
              setRegistroCompleto(true);
            } else {
              setHasCheckedIn(false);
              setRegistroCompleto(false);
            }

            // Actualizar datos de asistencia
            actualizarDatosAsistencia(result.data.registro);
          } else {
            // No hay registro hoy
            setHasCheckedIn(false);
            setRegistroCompleto(false);
            actualizarDatosAsistencia(null);
          }
        } catch (error) {
          console.error("Error verificando estado del registro:", error);
          navigate("/");
        }
      };

      verificarEstadoRegistro();

      // Recargar datos de asistencia cuando regreses del registro
      cargarDatosAsistencia();
      cargarEstadisticas();

      // Limpiar el mensaje del state para evitar refrescos innecesarios
      window.history.replaceState({}, document.title);
    }
  }, [location.state, actualizarDatosAsistencia, navigate]);

  // Cargar datos del empleado al inicializar
  useEffect(() => {
    const cargarDatosEmpleado = async () => {
      try {
        setCargandoDatos(true);

        const result = await apiService.obtenerMiPerfil();
        setUserData({
          nombre: result.data.nombre,
          email: result.data.email,
          telefono: result.data.telefono,
          departamento: result.data.departamento,
          cargo: result.data.cargo,
          ubicacion: result.data.ubicacion,
          fechaIngreso: result.data.fechaIngreso,
          tipoContrato: result.data.modalidad, // Usar modalidad como tipo de contrato
          avatar: null,
          iniciales: result.data.iniciales,
        });
      } catch (error) {
        navigate("/");
      } finally {
        setCargandoDatos(false);
      }
    };

    cargarDatosEmpleado();
    cargarDatosAsistencia();
    cargarEstadisticas();
  }, [navigate]);

  // Forzar logout al intentar navegar hacia atrás por seguridad
  useEffect(() => {
    const forceLogoutOnBack = () => {
      // Agregar entrada al historial para detectar navegación hacia atrás
      window.history.pushState(null, "", window.location.href);
    };

    // Ejecutar al montar el componente
    forceLogoutOnBack();

    // Listener para detectar navegación hacia atrás
    const handlePopState = (event: PopStateEvent) => {
      // Limpiar sesion usando storageService centralizado
      storageService.clearAll();

      // Redirigir al login con replace para limpiar historial
      navigate("/", { replace: true });

      // Mostrar mensaje opcional
      //alert('Por seguridad, la sesión se ha cerrado al detectar navegación hacia atrás.');
    };

    // Agregar listener
    window.addEventListener("popstate", handlePopState);

    // Cleanup
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [navigate]);

  // Estado para estadísticas reales
  const [estadisticas, setEstadisticas] = useState<{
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
  } | null>(null);
  const [cargandoEstadisticas, setCargandoEstadisticas] = useState(true);

  // Datos reales de asistencia desde la base de datos
  const [cargandoAsistencia, setCargandoAsistencia] = useState(true);

  // Estado para el menú móvil simple
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Cargar datos de asistencia del usuario
  const cargarDatosAsistencia = async () => {
    try {
      setCargandoAsistencia(true);
      const result = await apiService.obtenerMisRegistros(5);
      setAttendanceData(result.data);
    } catch (error) {
      setAttendanceData([]);
    } finally {
      setCargandoAsistencia(false);
    }
  };

  // Cargar estadísticas del empleado
  const cargarEstadisticas = async () => {
    try {
      setCargandoEstadisticas(true);
      const result = await apiService.obtenerEstadisticasEmpleado();
      setEstadisticas(result.data);
    } catch (error) {
      console.error("Error cargando estadísticas:", error);
      setEstadisticas(null);
    } finally {
      setCargandoEstadisticas(false);
    }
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
              <h3 className="font-semibold text-gray-900">Menú</h3>
              <p className="text-sm text-gray-500">
                Accede a tu perfil y opciones
              </p>
            </div>

            <div className="py-2">
              <button
                className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                onClick={() => {
                  navigate("/perfil");
                  setMobileMenuOpen(false);
                }}
              >
                <Settings className="h-4 w-4 mr-3" />
                Mi Perfil
              </button>

              <hr className="my-2" />

              <button
                className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                onClick={() => {
                  storageService.clearAuth();
                  navigate("/", { replace: true });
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
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header con logo y menubar */}
      <div className="bg-white border-b px-4 md:px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 md:gap-4">
            {/* Logo */}
            <img src={logo} alt="SISAP" className="h-8 md:h-10 w-auto" />
            <div className="hidden sm:block">
              <h2 className="text-base md:text-lg font-semibold text-gray-800">
                Sistema de Asistencia
              </h2>
              <p className="text-xs md:text-sm text-gray-500">
                Portal del Empleado
              </p>
            </div>
          </div>

          {/* Menubar desktop / Menu móvil */}
          <div className="flex items-center gap-4">
            {/* Reloj - Solo desktop */}
            <div className="hidden lg:flex flex-col items-end px-4 border-r">
              <p className="text-sm text-gray-500">
                {currentTime.toLocaleDateString("es-HN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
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
                    <User className="h-4 w-4 mr-2" />
                    Mi Perfil
                  </MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem onClick={() => navigate("/perfil")}>
                      <Settings className="h-4 w-4 mr-2" />
                      Mi Perfil
                    </MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem
                      onClick={() => {
                        storageService.clearAuth();
                        navigate("/", { replace: true });
                      }}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Cerrar Sesión
                    </MenubarItem>
                  </MenubarContent>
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
        <div className="max-w-7xl mx-auto space-y-4 md:space-y-6">
          {/* Tarjeta de Bienvenida y Perfil con Estado del Día */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            {/* Tarjeta Principal del Usuario */}
            <Card className="lg:col-span-2 bg-gradient-to-r from-gray-800 to-gray-900 text-white">
              <CardContent className="p-4 md:p-6">
                <div className="space-y-4">
                  {/* Sección superior - Avatar e info */}
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Avatar className="h-16 w-16 md:h-20 md:w-20 border-2 border-white">
                      <AvatarImage src={userData.avatar || ""} />
                      <AvatarFallback className="bg-[#EC2028] text-white text-lg md:text-xl">
                        {cargandoDatos
                          ? "..."
                          : userData.iniciales ||
                            userData.nombre
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 space-y-2">
                      <h1 className="text-xl md:text-2xl font-bold">
                        ¡Bienvenido, {userData.nombre}!
                      </h1>

                      {/* Info en móvil - más compacta */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-2 text-sm text-gray-300">
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-4 w-4" />
                          {userData.cargo}
                        </span>
                        <span className="flex items-center gap-1 hidden sm:flex">
                          <MapPin className="h-4 w-4" />
                          {userData.ubicacion}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="h-4 w-4" />
                          <span className="truncate">{userData.email}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="h-4 w-4" />
                          {userData.telefono}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Botón de registro - Full width en móvil */}
                  <Button
                    className={`w-full sm:w-auto ${
                      registroCompleto
                        ? "bg-gray-500 hover:bg-gray-600"
                        : hasCheckedIn
                        ? "bg-red-500 hover:bg-red-600"
                        : "bg-green-500 hover:bg-green-600"
                    } text-white`}
                    size="lg"
                    disabled={registroCompleto}
                    onClick={() => navigate("/registro-asistencia")}
                  >
                    <Clock className="mr-2 h-5 w-5" />
                    {registroCompleto
                      ? "Registro Completo"
                      : hasCheckedIn
                      ? "Registrar Salida"
                      : "Registrar Entrada"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Estado del Día - Desktop y Tablet */}
            <Card className="hidden lg:block">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Estado de Hoy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 py-6">
                <div className="flex items-center justify-between">
                  <span className="text-base text-gray-600">Estado:</span>
                  <Badge
                    className={
                      asistenciaHoy.estado === "Activo"
                        ? "bg-green-100 text-green-800 px-3 py-1"
                        : asistenciaHoy.estado === "Completo"
                        ? "bg-blue-100 text-blue-800 px-3 py-1"
                        : "bg-gray-100 text-gray-800 px-3 py-1"
                    }
                  >
                    {asistenciaHoy.estado}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-base text-gray-600">Entrada:</span>
                  <span className="font-medium text-lg">
                    {asistenciaHoy.horaEntrada
                      ? new Date(
                          `1970-01-01T${asistenciaHoy.horaEntrada}`
                        ).toLocaleTimeString("es-HN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "--:--"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-base text-gray-600">
                    Tiempo trabajado:
                  </span>
                  <span className="font-medium text-lg">
                    {asistenciaHoy.tiempoTrabajado}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Estadísticas Rápidas - Grid responsive */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardContent className="p-4 md:p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Calendar className="h-8 w-8 md:h-10 md:w-10 text-blue-500" />
                    <Badge variant="outline" className="text-sm">
                      Mes
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm md:text-base text-gray-600">
                      Días Trabajados
                    </p>
                    <p className="text-2xl md:text-3xl font-bold">
                      {cargandoEstadisticas
                        ? "--"
                        : `${estadisticas?.monthStats.diasTrabajados || 0}/${
                            estadisticas?.monthStats.diasHabiles || 0
                          }`}
                    </p>
                  </div>
                  <Progress
                    value={
                      estadisticas
                        ? (estadisticas.monthStats.diasTrabajados /
                            estadisticas.monthStats.diasHabiles) *
                          100
                        : 0
                    }
                    className="h-2"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 md:p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Activity className="h-8 w-8 md:h-10 md:w-10 text-purple-500" />
                    <Badge variant="outline" className="text-sm">
                      Asistencia
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm md:text-base text-gray-600">
                      % Asistencia
                    </p>
                    <p className="text-2xl md:text-3xl font-bold">
                      {cargandoEstadisticas
                        ? "--"
                        : `${estadisticas?.resumen.porcentajeAsistencia || 0}%`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="secondary" className="text-sm">
                      {cargandoEstadisticas
                        ? "--"
                        : estadisticas?.resumen.mesActual || ""}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Estado del día - Card para móvil y tablet pequeña */}
          <Card className="lg:hidden">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Estado de Hoy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-xs text-gray-600">Estado</p>
                  <Badge
                    className={
                      asistenciaHoy.estado === "Activo"
                        ? "bg-green-100 text-green-800"
                        : asistenciaHoy.estado === "Completo"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-gray-100 text-gray-800"
                    }
                  >
                    {asistenciaHoy.estado === "No registrado"
                      ? "Inactivo"
                      : asistenciaHoy.estado}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Entrada</p>
                  <p className="font-medium text-sm">
                    {asistenciaHoy.horaEntrada
                      ? new Date(
                          `1970-01-01T${asistenciaHoy.horaEntrada}`
                        ).toLocaleTimeString("es-HN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "--:--"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Trabajado</p>
                  <p className="font-medium text-sm">
                    {asistenciaHoy.tiempoTrabajado}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabla de Asistencia - Con scroll horizontal en móvil */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base md:text-lg">
                  Registro de Asistencia
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/mis-registros")}
                >
                  Ver todo
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 md:p-6">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="font-semibold text-gray-900 text-xs md:text-sm">
                        Fecha
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900 text-xs md:text-sm">
                        Entrada
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900 text-xs md:text-sm">
                        Salida
                      </TableHead>
                      <TableHead className="font-semibold text-gray-900 text-xs md:text-sm">
                        Total
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cargandoAsistencia ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-center text-gray-500"
                        >
                          Cargando registros de asistencia...
                        </TableCell>
                      </TableRow>
                    ) : attendanceData.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-center text-gray-500"
                        >
                          No hay registros de asistencia disponibles
                        </TableCell>
                      </TableRow>
                    ) : (
                      attendanceData.map(
                        (record: RegistroAsistenciaCompleto, index) => (
                          <TableRow
                            key={record.id || index}
                            className="hover:bg-gray-50"
                          >
                            <TableCell className="font-medium text-xs md:text-sm">
                              {record.fecha_formateada}
                            </TableCell>
                            <TableCell className="text-xs md:text-sm">
                              {record.hora_entrada || "--:--"}
                            </TableCell>
                            <TableCell className="text-xs md:text-sm">
                              {record.hora_salida || "--:--"}
                            </TableCell>
                            <TableCell className="text-xs md:text-sm">
                              {record.horas_trabajadas || "--"}
                            </TableCell>
                          </TableRow>
                        )
                      )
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
              2025 - Sistema de Asistencia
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

export default MenuPage;
