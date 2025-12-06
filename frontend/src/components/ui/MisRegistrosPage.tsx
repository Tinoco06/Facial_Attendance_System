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
  ArrowLeft,
  Calendar,
  Clock,
  Timer,
  Search,
  Filter,
  Loader2,
  CalendarDays
} from "lucide-react";
import { apiService } from "@/services/api";
import { formatearFechaDisplay } from "@/utils/dateUtils";
import { BackButton } from "@/components/common/BackButton";
import logo from "@/assets/logo.png";

interface RegistroAsistenciaCompleto {
  id?: number;
  fecha: string;
  fecha_formateada: string;
  hora_entrada: string | null;
  hora_salida: string | null;
  horas_trabajadas: string;
  empleado_id: number;
  metodo_entrada?: string;
  metodo_salida?: string;
  observaciones?: string;
  estado_asistencia: string;
  created_at?: string;
  updated_at?: string;
}

export default function MisRegistrosPage() {
  const navigate = useNavigate();
  const [registros, setRegistros] = useState<RegistroAsistenciaCompleto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtroFecha, setFiltroFecha] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const registrosPorPagina = 20;

  // Cargar registros de asistencia
  const cargarRegistros = async (paginaActual: number = 1, filtroFechaParam: string = filtroFecha) => {
    try {
      setCargando(true);
      
      const params: any = {
        limit: registrosPorPagina,
        offset: (paginaActual - 1) * registrosPorPagina
      };
      
      if (filtroFechaParam) {
        params.fecha = filtroFechaParam;
      }

      const result = await apiService.obtenerMisRegistros(params.limit, params.offset, params.fecha);
      setRegistros(result.data);
      setTotalRegistros(result.pagination?.total || result.data.length);
    } catch (error) {
      console.error("Error cargando registros:", error);
      setRegistros([]);
    } finally {
      setCargando(false);
    }
  };

  // Cargar datos inicial
  useEffect(() => {
    cargarRegistros(1);
  }, []);

  // Filtrar por fecha
  const handleFiltroFecha = (nuevaFecha: string) => {
    setFiltroFecha(nuevaFecha);
    setPagina(1);
    cargarRegistros(1, nuevaFecha);
  };

  // Cambiar página
  const cambiarPagina = (nuevaPagina: number) => {
    setPagina(nuevaPagina);
    cargarRegistros(nuevaPagina);
  };

  // Funcion de formateo movida a utils/dateUtils.ts

  // Calcular total de páginas
  const totalPaginas = Math.ceil(totalRegistros / registrosPorPagina);

  // Filtrar registros localmente por búsqueda
  const registrosFiltrados = registros.filter(registro =>
    registro.fecha_formateada.toLowerCase().includes(busqueda.toLowerCase()) ||
    registro.hora_entrada?.includes(busqueda) ||
    registro.hora_salida?.includes(busqueda)
  );

  // Obtener badge de estado basado en estado_asistencia de BD
  const getBadgeEstado = (registro: RegistroAsistenciaCompleto) => {
    const estado = registro.estado_asistencia?.toLowerCase() || 'presente';
    const tieneEntradaYSalida = registro.hora_entrada && registro.hora_salida;
    
    if (tieneEntradaYSalida) {
      // Completo con estado específico
      if (estado === 'tarde') {
        return <Badge className="bg-orange-100 text-orange-800">Tarde - Completo</Badge>;
      } else {
        return <Badge className="bg-green-100 text-green-800">Presente - Completo</Badge>;
      }
    } else if (registro.hora_entrada) {
      // Incompleto con estado específico
      if (estado === 'tarde') {
        return <Badge className="bg-yellow-100 text-yellow-800">Tarde - Incompleto</Badge>;
      } else {
        return <Badge className="bg-blue-100 text-blue-800">Presente - Incompleto</Badge>;
      }
    } else {
      // Sin entrada
      return <Badge className="bg-gray-100 text-gray-800">Ausente</Badge>;
    }
  };

  // Formatear horas trabajadas (el backend ya devuelve el formato correcto)
  const formatearHoras = (horas: string) => {
    // El backend ya devuelve en formato "Xh Ym", solo necesitamos mostrarlo
    return horas || "0h 0m";
  };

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
                  Mis Registros de Asistencia
                </h1>
                <p className="text-gray-600">
                  Historial completo de tu asistencia
                </p>
              </div>
              <BackButton to="/menu" />
            </div>
          </CardContent>
        </Card>

        {/* Filtros y búsqueda */}
        <Card>
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Búsqueda */}
              <div className="flex-1">
                <Label htmlFor="busqueda">Buscar registros</Label>
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="busqueda"
                    placeholder="Buscar por fecha, hora..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Filtro por fecha */}
              <div className="md:w-48">
                <Label htmlFor="filtroFecha">Filtrar por fecha</Label>
                <div className="relative mt-1">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="filtroFecha"
                    type="date"
                    value={filtroFecha}
                    onChange={(e) => handleFiltroFecha(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Limpiar filtros */}
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setFiltroFecha("");
                    setBusqueda("");
                    setPagina(1);
                    cargarRegistros(1, "");
                  }}
                  className="flex items-center gap-2"
                >
                  <Filter className="h-4 w-4" />
                  Limpiar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabla de registros */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Registros ({totalRegistros})
              </CardTitle>
              
              {filtroFecha && (
                <div className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                  Filtrado por: <span className="font-medium">{formatearFechaDisplay(filtroFecha)}</span>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {cargando ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-[#EC2028]" />
                <span className="ml-2">Cargando registros...</span>
              </div>
            ) : registrosFiltrados.length === 0 ? (
              <div className="text-center p-8">
                <CalendarDays className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">No hay registros para mostrar</p>
                <p className="text-sm text-gray-500">
                  {busqueda || filtroFecha ? 'Intenta cambiar los filtros de búsqueda' : 'Aún no tienes registros de asistencia'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            Entrada
                          </div>
                        </TableHead>
                        <TableHead>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            Salida
                          </div>
                        </TableHead>
                        <TableHead>
                          <div className="flex items-center gap-1">
                            <Timer className="h-4 w-4" />
                            Horas
                          </div>
                        </TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Observaciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {registrosFiltrados.map((registro) => (
                        <TableRow key={registro.id || registro.fecha}>
                          <TableCell className="font-medium">
                            {registro.fecha_formateada}
                          </TableCell>
                          <TableCell>
                            {registro.hora_entrada ? (
                              <span className="text-green-700 font-mono">
                                {registro.hora_entrada}
                              </span>
                            ) : (
                              <span className="text-gray-400">--:--</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {registro.hora_salida ? (
                              <span className="text-blue-700 font-mono">
                                {registro.hora_salida}
                              </span>
                            ) : (
                              <span className="text-gray-400">--:--</span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono">
                            {registro.horas_trabajadas 
                              ? formatearHoras(registro.horas_trabajadas)
                              : "0:00"
                            }
                          </TableCell>
                          <TableCell>
                            {getBadgeEstado(registro)}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-gray-600">
                              {registro.observaciones || "--"}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Paginación */}
                {totalPaginas > 1 && (
                  <div className="flex items-center justify-between mt-6">
                    <p className="text-sm text-gray-600">
                      Mostrando {((pagina - 1) * registrosPorPagina) + 1} a {Math.min(pagina * registrosPorPagina, totalRegistros)} de {totalRegistros} registros
                    </p>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => cambiarPagina(pagina - 1)}
                        disabled={pagina === 1}
                      >
                        Anterior
                      </Button>
                      
                      <span className="text-sm">
                        Página {pagina} de {totalPaginas}
                      </span>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => cambiarPagina(pagina + 1)}
                        disabled={pagina === totalPaginas}
                      >
                        Siguiente
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-gray-500 py-4">
          SISAP 2025 - Sistema Integral de Asistencia Personal
        </div>
      </div>
    </div>
  );
}