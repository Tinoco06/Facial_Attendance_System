import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/shadcn/table";
import { Badge } from "@/components/ui/shadcn/badge";
import { Avatar, AvatarFallback } from "@/components/ui/shadcn/avatar";
import {
  Calendar,
  FileText,
  BarChart3,
  Download,
  Filter,
  Printer,
  Users,
  Building,
  Loader2,
  ArrowLeft,
  FileSpreadsheet,
  Search,
  X,
  TrendingUp,
  Eye,
  EyeOff,
} from "lucide-react";
import { Input } from "@/components/ui/shadcn/input";
import { apiService } from "@/services/api";
import { formatearFechaLocal, obtenerFechaHoyISO } from "@/utils/dateUtils";
import { calcularHorasTrabajadas } from "@/utils/timeCalculations";
import { BackButton } from "@/components/common/BackButton";
import logo from "@/assets/logo.png";
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';

// Importar componentes de gráficos
import GraficoCircularAsistencia from "./graficos/GraficoCircularAsistencia";
import GraficoBarrasDepartamentos from "./graficos/GraficoBarrasDepartamentos";
import type { DatosAsistencia } from "./graficos/GraficoCircularAsistencia";
import type { DatosDepartamento } from "./graficos/GraficoBarrasDepartamentos";

/**
 * INTERFACES PARA TIPADO TYPESCRIPT
 * Definimos las estructuras de datos que usaremos en los reportes
 */

// Estructura básica de un empleado en el reporte
interface EmpleadoReporte {
  id: number;
  nombres: string;
  apellidos: string;
  iniciales: string;
  departamento: string;
  estado: 'presente' | 'ausente' | 'tarde';
  horaEntrada?: string;
  horaSalida?: string;
  horasTrabajadas?: string;
  // Para reportes semanales/mensuales
  estadisticasPeriodo?: {
    diasTrabajados: number;
    diasEsperados: number;
    diasPresentes: number;
    diasTarde: number;
    diasAusentes: number;
    porcentajeAsistencia: number;
  };
}

// Estructura para filtros de reportes
interface FiltrosReporte {
  fechaInicio: string;
  fechaFin: string;
  departamento: string;
  empleado: string;
}

// Tipos de reporte disponibles
type TipoReporte = 'diario' | 'semanal' | 'mensual';

/**
 * COMPONENTE PRINCIPAL DE REPORTES
 * Maneja la interfaz principal con tabs y filtros para los tres tipos de reporte
 */
export default function ReportesPage() {
  const navigate = useNavigate();
  const { tipo } = useParams<{ tipo: TipoReporte }>();


  //  ESTADOS PARA CONTROL DE LA INTERFAZ
  const [tipoActivo, setTipoActivo] = useState<TipoReporte>(tipo || 'diario');
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [datosReporte, setDatosReporte] = useState<EmpleadoReporte[]>([]);

  // ESTADOS PARA PAGINACIÓN
  const [paginaActual, setPaginaActual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [registrosPorPagina, setRegistrosPorPagina] = useState(50);
  const [tieneSiguientePagina, setTieneSiguientePagina] = useState(false);
  const [tieneAnteriorPagina, setTieneAnteriorPagina] = useState(false);

  //  ESTADOS PARA FILTROS
  const [filtros, setFiltros] = useState<FiltrosReporte>(() => {
    const ahora = new Date();
    const año = ahora.getFullYear();
    const mes = (ahora.getMonth() + 1).toString().padStart(2, '0');
    const dia = ahora.getDate().toString().padStart(2, '0');
    const fechaHoy = `${año}-${mes}-${dia}`;

    return {
      fechaInicio: fechaHoy, // Fecha actual por defecto
      fechaFin: fechaHoy,
      departamento: '', // Todos los departamentos
      empleado: '' // Todos los empleados
    };
  });

  // ESTADOS PARA DATOS DE APOYO (dropdowns de filtros)
  const [departamentos, setDepartamentos] = useState<Array<{ id: number, nombre: string }>>([]);
  const [empleados, setEmpleados] = useState<Array<{ id: number, nombreCompleto: string }>>([]);

  // ESTADOS PARA GRÁFICOS
  const [mostrarGraficos, setMostrarGraficos] = useState(false);
  const [cargandoGraficos, setCargandoGraficos] = useState(false);
  const [exportandoPDF, setExportandoPDF] = useState(false);
  const [datosGraficos, setDatosGraficos] = useState<{
    circular: DatosAsistencia | null;
    barras: DatosDepartamento[] | null;
  }>({
    circular: null,
    barras: null
  });

  // ESTADOS PARA BÚSQUEDA DE EMPLEADOS
  const [busquedaEmpleado, setBusquedaEmpleado] = useState('');
  const [mostrarDropdownEmpleados, setMostrarDropdownEmpleados] = useState(false);
  const [empleadoSeleccionado, setEmpleadoSeleccionado] = useState<{ id: number, nombreCompleto: string } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /**
   * EFECTO PARA CAMBIAR TIPO DE REPORTE
   * Se ejecuta cuando cambia el parámetro de la URL
   */
  useEffect(() => {

    if (tipo && ['diario', 'semanal', 'mensual'].includes(tipo)) {
      setTipoActivo(tipo);

      // Ajustar fechas segun el tipo de reporte usando timezone local
      const hoy = new Date();

      switch (tipo) {
        case 'diario':
          const fechaHoy = formatearFechaLocal(hoy);
          setFiltros(prev => ({
            ...prev,
            fechaInicio: fechaHoy,
            fechaFin: fechaHoy
          }));
          break;
        case 'semanal':
          // Calcular inicio de semana (lunes)
          const inicioSemana = new Date(hoy);
          inicioSemana.setDate(hoy.getDate() - hoy.getDay() + 1);
          const finSemana = new Date(inicioSemana);
          finSemana.setDate(inicioSemana.getDate() + 4); // Viernes

          setFiltros(prev => ({
            ...prev,
            fechaInicio: formatearFechaLocal(inicioSemana),
            fechaFin: formatearFechaLocal(finSemana)
          }));
          break;
        case 'mensual':
          // Primer y último día del mes actual
          const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
          const finMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);

          setFiltros(prev => ({
            ...prev,
            fechaInicio: formatearFechaLocal(inicioMes),
            fechaFin: formatearFechaLocal(finMes)
          }));
          break;
      }
    } else {
    }
  }, [tipo]);

  /**
   * EFECTO PARA MONITOREAR CAMBIOS EN TIPO ACTIVO
   */
  useEffect(() => {
  }, [tipoActivo]);

  /**
   * FUNCIÓN PARA CARGAR DATOS DEL REPORTE
   * Hace la llamada al API según los filtros seleccionados y paginación
   */
  const cargarDatosReporte = async (pagina = paginaActual, limite = registrosPorPagina) => {
    try {
      setCargandoDatos(true);

      // Preparar parámetros para el API incluyendo paginación
      const params = {
        fecha_inicio: filtros.fechaInicio,
        fecha_fin: filtros.fechaFin,
        departamento_id: filtros.departamento || undefined,
        empleado_id: filtros.empleado || undefined,
        tipo: tipoActivo,
        page: pagina,
        limit: limite
      };

      // Llamar al nuevo endpoint de reportes
      const result = await apiService.obtenerReporteAsistencia(params);


      // Transformar datos para la interfaz
      const datosTransformados: EmpleadoReporte[] = result.data.map((empleado: any) => {
        // Para reportes diarios, usar el primer registro
        const primerRegistro = empleado.registros?.[0];

        if (tipoActivo === 'diario') {
          return {
            id: empleado.id,
            nombres: empleado.nombres,
            apellidos: empleado.apellidos,
            iniciales: empleado.iniciales,
            departamento: empleado.departamento,
            estado: primerRegistro?.estado || 'ausente',
            horaEntrada: primerRegistro?.horaEntrada || undefined,
            horaSalida: primerRegistro?.horaSalida || undefined,
            horasTrabajadas: calcularHorasTrabajadas(primerRegistro?.horaEntrada, primerRegistro?.horaSalida)
          };
        } else {
          // Para reportes semanales/mensuales: usar estadisticas calculadas por el backend
          const stats = empleado.estadisticas || {
            diasPresentes: 0,
            diasTarde: 0,
            diasAusentes: 0,
            diasLaborables: 0
          };

          const diasTrabajados = stats.diasPresentes + stats.diasTarde;

          // Usar diasLaborables del backend (fuente unica de verdad)
          const diasEsperados = stats.diasLaborables || 0;
          const diasAusentes = stats.diasAusentes || 0;

          // Calcular porcentaje de asistencia
          const porcentajeAsistencia = diasEsperados > 0
            ? Math.round((diasTrabajados / diasEsperados) * 100)
            : 0;

          // Determinar estado general basado en porcentaje para cumplir interfaz
          let estadoGeneral: 'presente' | 'tarde' | 'ausente' = 'ausente';
          if (porcentajeAsistencia >= 80) {
            estadoGeneral = 'presente';
          } else if (porcentajeAsistencia >= 60) {
            estadoGeneral = 'tarde';
          }

          return {
            id: empleado.id,
            nombres: empleado.nombres,
            apellidos: empleado.apellidos,
            iniciales: empleado.iniciales,
            departamento: empleado.departamento,
            estado: estadoGeneral, // Agregar estado requerido por la interfaz
            estadisticasPeriodo: {
              diasTrabajados,
              diasEsperados,
              diasPresentes: stats.diasPresentes,
              diasTarde: stats.diasTarde,
              diasAusentes,
              porcentajeAsistencia
            }
          };
        }
      });


      setDatosReporte(datosTransformados);

      // Actualizar estados de paginación
      if (result.pagination) {
        setPaginaActual(result.pagination.currentPage);
        setTotalPaginas(result.pagination.totalPages);
        setTotalRegistros(result.pagination.totalRecords);
        setRegistrosPorPagina(result.pagination.recordsPerPage);
        setTieneSiguientePagina(result.pagination.hasNextPage);
        setTieneAnteriorPagina(result.pagination.hasPrevPage);
      }

    } catch (error) {
      console.error("[ERROR Reportes] Error cargando datos:", error);
      setDatosReporte([]);
      // Resetear paginación en caso de error
      setPaginaActual(1);
      setTotalPaginas(1);
      setTotalRegistros(0);
      setTieneSiguientePagina(false);
      setTieneAnteriorPagina(false);
    } finally {
      setCargandoDatos(false);
    }
  };

  // Funciones de calculo movidas a utils/timeCalculations.ts

  /**
   * FUNCIÓN PARA CARGAR DEPARTAMENTOS
   * Obtiene la lista de departamentos para el filtro dropdown
   */
  const cargarDepartamentos = async () => {
    try {
      const result = await apiService.obtenerCatalogosEmpleados();
      setDepartamentos(result.data.departamentos);
    } catch (error) {
      console.error("Error cargando departamentos:", error);
      setDepartamentos([]);
    }
  };

  /**
   * FUNCIÓN PARA CARGAR EMPLEADOS
   * Obtiene la lista de empleados para el filtro dropdown con búsqueda
   */
  const cargarEmpleados = async (busqueda = '') => {
    try {

      // Usar el endpoint existente para obtener empleados de hoy como base
      // En una implementación real, crearías un endpoint específico para búsqueda
      const result = await apiService.obtenerResumenEmpleadosHoy();

      let empleadosBasicos = result.data.map((emp: any) => ({
        id: emp.id,
        nombreCompleto: `${emp.nombres} ${emp.apellidos}`
      }));

      // Filtrar por búsqueda si existe
      if (busqueda.trim()) {
        empleadosBasicos = empleadosBasicos.filter((emp: any) =>
          emp.nombreCompleto.toLowerCase().includes(busqueda.toLowerCase())
        );
      }

      // Limitar a 20 resultados para mejor performance
      empleadosBasicos = empleadosBasicos.slice(0, 20);

      setEmpleados(empleadosBasicos);

    } catch (error) {
      console.error("Error cargando empleados:", error);
      setEmpleados([]);
    }
  };

  /**
   * FUNCIONES PARA MANEJO DE BÚSQUEDA DE EMPLEADOS
   */
  const manejarBusquedaEmpleado = (valor: string) => {
    setBusquedaEmpleado(valor);
    setMostrarDropdownEmpleados(true);

    // Debounce la búsqueda para mejor performance
    const timeoutId = setTimeout(() => {
      cargarEmpleados(valor);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  const seleccionarEmpleado = (empleado: { id: number, nombreCompleto: string }) => {
    setEmpleadoSeleccionado(empleado);
    setBusquedaEmpleado(empleado.nombreCompleto);
    setFiltros(prev => ({ ...prev, empleado: empleado.id.toString() }));
    setMostrarDropdownEmpleados(false);
  };

  const limpiarSeleccionEmpleado = () => {
    setEmpleadoSeleccionado(null);
    setBusquedaEmpleado('');
    setFiltros(prev => ({ ...prev, empleado: '' }));
    cargarEmpleados(); // Recargar lista completa
  };

  /**
   * EFECTO PARA CERRAR DROPDOWN AL HACER CLICK FUERA
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMostrarDropdownEmpleados(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  /**
   * EFECTO INICIAL
   * Carga datos de apoyo al montar el componente
   */
  useEffect(() => {
    cargarDepartamentos();
    cargarEmpleados();
  }, []);

  /**
   * EFECTO PARA RECARGAR DATOS
   * Se ejecuta cuando cambian los filtros o el tipo de reporte
   */
  useEffect(() => {
    // Resetear paginación cuando cambien los filtros
    setPaginaActual(1);
    cargarDatosReporte(1, registrosPorPagina);
  }, [tipoActivo, filtros]);

  /**
   * FUNCIÓN PARA OBTENER BADGE DE ESTADO
   * Retorna el componente Badge con color según el estado
   */
  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'presente':
        return <Badge className="bg-green-100 text-green-800">Presente</Badge>;
      case 'tarde':
        return <Badge className="bg-yellow-100 text-yellow-800">Tarde</Badge>;
      case 'ausente':
        return <Badge className="bg-red-100 text-red-800">Ausente</Badge>;
      default:
        return <Badge variant="secondary">Desconocido</Badge>;
    }
  };

  /**
   * FUNCIÓN PARA IMPRIMIR REPORTE DIRECTAMENTE
   * Abre ventana de impresión del navegador con formato optimizado
   */
  const imprimirReporte = () => {
    try {
      setExportandoPDF(true);

      // Preparar datos para la impresión
      const fechaActual = new Date().toLocaleDateString('es-HN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      const rangoFechas = filtros.fechaInicio === filtros.fechaFin
        ? new Date(filtros.fechaInicio + 'T00:00:00').toLocaleDateString('es-HN', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
        : `${new Date(filtros.fechaInicio + 'T00:00:00').toLocaleDateString('es-HN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })} - ${new Date(filtros.fechaFin + 'T00:00:00').toLocaleDateString('es-HN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        })}`;

      // Calcular estadísticas según tipo de reporte
      let totalPresentes, totalTardes, totalAusentes, porcentajeAsistencia;

      if (tipoActivo === 'diario') {
        totalPresentes = datosReporte.filter(e => e.estado === 'presente').length;
        totalTardes = datosReporte.filter(e => e.estado === 'tarde').length;
        totalAusentes = datosReporte.filter(e => e.estado === 'ausente').length;
        porcentajeAsistencia = datosReporte.length > 0
          ? Math.round(((totalPresentes + totalTardes) / datosReporte.length) * 100)
          : 0;
      } else {
        // Para semanales/mensuales: sumar días de las estadísticas
        totalPresentes = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasPresentes || 0), 0);
        totalTardes = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasTarde || 0), 0);
        totalAusentes = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasAusentes || 0), 0);
        const totalDiasEsperados = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasEsperados || 0), 0);
        porcentajeAsistencia = totalDiasEsperados > 0
          ? Math.round(((totalPresentes + totalTardes) / totalDiasEsperados) * 100)
          : 0;
      }

      // Crear contenido HTML para impresión
      const contenidoImpresion = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reporte de Asistencia - ${rangoFechas}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #333;
              margin: 0;
              padding: 20px;
            }
            
            .no-print { display: none; }
            
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 3px solid #EC2028;
            }
            
            .logo {
              font-size: 28px;
              font-weight: bold;
              color: #EC2028;
              margin-bottom: 5px;
            }
            
            .subtitle {
              font-size: 18px;
              color: #666;
              margin: 5px 0;
            }
            
            .info-section {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 20px;
              margin-bottom: 25px;
              padding: 15px;
              background: #f8f9fa;
              border-radius: 8px;
            }
            
            .info-item {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              border-bottom: 1px solid #ddd;
            }
            
            .info-label { font-weight: bold; color: #555; }
            .info-value { color: #333; }
            
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
              background: white;
            }
            
            th, td {
              padding: 12px 8px;
              text-align: left;
              border: 1px solid #ddd;
              vertical-align: middle;
            }
            
            th {
              background: linear-gradient(135deg, #EC2028 0%, #d91b24 100%);
              color: white;
              font-weight: bold;
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            
            tbody tr:nth-child(even) { background: #f9f9f9; }
            tbody tr:hover { background: #f5f5f5; }
            
            .empleado-info {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            
            .iniciales {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              width: 28px;
              height: 28px;
              background: #EC2028;
              color: white;
              border-radius: 50%;
              font-size: 10px;
              font-weight: bold;
            }
            
            .estado-presente { 
              background: #dcfce7; 
              color: #16a34a; 
              padding: 4px 8px; 
              border-radius: 12px; 
              font-weight: 600;
              font-size: 10px;
            }
            
            .estado-tarde { 
              background: #fef3c7; 
              color: #d97706; 
              padding: 4px 8px; 
              border-radius: 12px; 
              font-weight: 600;
              font-size: 10px;
            }
            
            .estado-ausente { 
              background: #fee2e2; 
              color: #dc2626; 
              padding: 4px 8px; 
              border-radius: 12px; 
              font-weight: 600;
              font-size: 10px;
            }
            
            .estadisticas {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 15px;
              margin: 25px 0;
            }
            
            .stat-card {
              text-align: center;
              padding: 15px;
              border-radius: 8px;
              border: 1px solid #e5e5e5;
            }
            
            .stat-card.presentes { background: #f0fdf4; border-color: #16a34a; }
            .stat-card.tardes { background: #fffbeb; border-color: #d97706; }
            .stat-card.ausentes { background: #fef2f2; border-color: #dc2626; }
            .stat-card.total { background: #f0f9ff; border-color: #3b82f6; }
            
            .stat-numero {
              font-size: 24px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            
            .stat-numero.presentes { color: #16a34a; }
            .stat-numero.tardes { color: #d97706; }
            .stat-numero.ausentes { color: #dc2626; }
            .stat-numero.total { color: #3b82f6; }
            
            .stat-label {
              font-size: 11px;
              color: #666;
              text-transform: uppercase;
              font-weight: 600;
            }
            
            .footer {
              margin-top: 30px;
              text-align: center;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              color: #666;
              font-size: 11px;
            }
            
            .resumen-periodo {
              background: #f8fafc;
              padding: 15px;
              border-radius: 8px;
              margin: 20px 0;
              border-left: 4px solid #EC2028;
            }
            
            .dias-trabajados { color: #3b82f6; font-weight: bold; }
            .porcentaje-positivo { color: #16a34a; font-weight: bold; }
            .porcentaje-medio { color: #d97706; font-weight: bold; }
            .porcentaje-bajo { color: #dc2626; font-weight: bold; }
            
            @media print {
              body { margin: 0; padding: 15px; font-size: 11px; }
              .header { margin-bottom: 20px; }
              .info-section { margin-bottom: 15px; padding: 10px; }
              .estadisticas { margin: 15px 0; }
              th, td { padding: 8px 6px; }
              .no-print { display: none !important; }
              
              /* Forzar salto de página si es necesario */
              .page-break { page-break-before: always; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">SISAP - Sistema de Asistencia</div>
            <div class="subtitle">Reporte ${tipoActivo.charAt(0).toUpperCase() + tipoActivo.slice(1)} de Asistencia</div>
            <div style="font-size: 14px; color: #888; margin-top: 10px;">${rangoFechas}</div>
          </div>

          <div class="info-section">
            <div>
              <div class="info-item">
                <span class="info-label">Período:</span>
                <span class="info-value">${rangoFechas}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Tipo de Reporte:</span>
                <span class="info-value">${tipoActivo.charAt(0).toUpperCase() + tipoActivo.slice(1)}</span>
              </div>
            </div>
            <div>
              <div class="info-item">
                <span class="info-label">Generado:</span>
                <span class="info-value">${fechaActual}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Total Empleados:</span>
                <span class="info-value">${datosReporte.length}</span>
              </div>
            </div>
          </div>

          <div class="estadisticas">
            <div class="stat-card presentes">
              <div class="stat-numero presentes">${totalPresentes}</div>
              <div class="stat-label">Presentes</div>
            </div>
            <div class="stat-card tardes">
              <div class="stat-numero tardes">${totalTardes}</div>
              <div class="stat-label">Tardanzas</div>
            </div>
            <div class="stat-card ausentes">
              <div class="stat-numero ausentes">${totalAusentes}</div>
              <div class="stat-label">Ausentes</div>
            </div>
            <div class="stat-card total">
              <div class="stat-numero total">${porcentajeAsistencia}%</div>
              <div class="stat-label">Asistencia</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 30%;">Empleado</th>
                <th style="width: 20%;">Departamento</th>
                ${tipoActivo === 'diario' ? `
                  <th style="width: 15%;">Entrada</th>
                  <th style="width: 15%;">Salida</th>
                  <th style="width: 15%;">Horas</th>
                ` : `
                  <th style="width: 12%;">Trab./Esp.</th>
                  <th style="width: 8%;">Pres.</th>
                  <th style="width: 8%;">Tard.</th>
                  <th style="width: 8%;">Aus.</th>
                  <th style="width: 10%;">% Asist.</th>
                `}
                <th style="width: 15%;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${datosReporte.map(empleado => {
        // Para reportes diarios usar estado directo
        let estadoDisplay, estadoClass;

        if (tipoActivo === 'diario') {
          estadoDisplay = empleado.estado.charAt(0).toUpperCase() + empleado.estado.slice(1);
          estadoClass = `estado-${empleado.estado}`;
        } else {
          // Para semanales/mensuales: determinar estado basado en porcentaje de asistencia
          const porcentaje = empleado.estadisticasPeriodo?.porcentajeAsistencia || 0;
          if (porcentaje >= 80) {
            estadoDisplay = 'Regular';
            estadoClass = 'estado-presente';
          } else if (porcentaje >= 60) {
            estadoDisplay = 'Irregular';
            estadoClass = 'estado-tarde';
          } else {
            estadoDisplay = 'Crítico';
            estadoClass = 'estado-ausente';
          }
        }

        return `
                  <tr>
                    <td>
                      <div class="empleado-info">
                        <span class="iniciales">${empleado.iniciales}</span>
                        <span>${empleado.nombres} ${empleado.apellidos}</span>
                      </div>
                    </td>
                    <td>${empleado.departamento}</td>
                    ${tipoActivo === 'diario' ? `
                      <td>${empleado.horaEntrada || '--:--'}</td>
                      <td>${empleado.horaSalida || '--:--'}</td>
                      <td>${empleado.horasTrabajadas || '--'}</td>
                    ` : `
                      <td class="dias-trabajados">${empleado.estadisticasPeriodo?.diasTrabajados || 0}/${empleado.estadisticasPeriodo?.diasEsperados || 0}</td>
                      <td style="text-align: center; color: #16a34a; font-weight: 600;">${empleado.estadisticasPeriodo?.diasPresentes || 0}</td>
                      <td style="text-align: center; color: #d97706; font-weight: 600;">${empleado.estadisticasPeriodo?.diasTarde || 0}</td>
                      <td style="text-align: center; color: #dc2626; font-weight: 600;">${empleado.estadisticasPeriodo?.diasAusentes || 0}</td>
                      <td style="text-align: center;" class="${(empleado.estadisticasPeriodo?.porcentajeAsistencia || 0) >= 80
            ? 'porcentaje-positivo'
            : (empleado.estadisticasPeriodo?.porcentajeAsistencia || 0) >= 60
              ? 'porcentaje-medio'
              : 'porcentaje-bajo'
          }">${empleado.estadisticasPeriodo?.porcentajeAsistencia || 0}%</td>
                    `}
                    <td><span class="${estadoClass}">${estadoDisplay}</span></td>
                  </tr>
                `;
      }).join('')}
            </tbody>
          </table>

          ${tipoActivo !== 'diario' ? `
            <div class="resumen-periodo">
              <h3 style="margin-bottom: 10px; color: #EC2028;">Resumen del Período</h3>
              <p style="margin: 5px 0;"><strong>Días laborables en el período:</strong> ${datosReporte[0]?.estadisticasPeriodo?.diasEsperados || 0}</p>
              <p style="margin: 5px 0;"><strong>Promedio de asistencia:</strong> ${porcentajeAsistencia}%</p>
              <p style="margin: 5px 0; font-size: 11px; color: #666;">
                * Los días esperados se calculan como días laborables (lunes a viernes) en el rango seleccionado.
              </p>
            </div>
          ` : ''}

          <div class="footer">
            <p><strong>SISAP - Sistema Integral de Asistencia Personal</strong></p>
            <p>Generado el ${fechaActual} • Total de registros: ${datosReporte.length}</p>
            <p style="margin-top: 8px; font-size: 10px;">© 2025 Todos los derechos reservados</p>
          </div>
        </body>
        </html>
      `;

      // Abrir ventana de impresión
      const ventanaImpresion = window.open('', '_blank', 'width=800,height=600');

      if (ventanaImpresion) {
        ventanaImpresion.document.open();
        ventanaImpresion.document.write(contenidoImpresion);
        ventanaImpresion.document.close();

        // Esperar a que se cargue el contenido y luego imprimir
        ventanaImpresion.onload = () => {
          setTimeout(() => {
            ventanaImpresion.focus();
            ventanaImpresion.print();
          }, 500);
        };

      } else {
        alert('No se pudo abrir la ventana de impresión. Verifique que no esté bloqueada por el navegador.');
      }


    } catch (error) {
      console.error("Error en impresión:", error);
      alert('Error al abrir la ventana de impresión. Por favor intente nuevamente.');
    } finally {
      setExportandoPDF(false);
    }
  };

  /**
   * FUNCIÓN PARA EXPORTAR A EXCEL
   * Usa SheetJS para crear un archivo Excel del reporte actual
   */
  const exportarAExcel = async () => {
    try {

      if (datosReporte.length === 0) {
        alert('No hay datos para exportar');
        return;
      }

      // Preparar datos para Excel según el tipo de reporte
      const datosExcel = datosReporte.map((empleado, index) => {

        const datosBase = {
          'No.': index + 1,
          'Nombre Completo': `${empleado.nombres || ''} ${empleado.apellidos || ''}`.trim() || 'Sin nombre',
          'Departamento': empleado.departamento || 'Sin departamento'
        };

        if (tipoActivo === 'diario') {
          // Datos para reporte diario
          return {
            ...datosBase,
            'Hora de Entrada': empleado.horaEntrada || '--:--',
            'Hora de Salida': empleado.horaSalida || '--:--',
            'Horas Trabajadas': empleado.horasTrabajadas || '--',
            'Estado de Asistencia': empleado.estado ?
              empleado.estado.charAt(0).toUpperCase() + empleado.estado.slice(1) : 'Desconocido'
          };
        } else {
          // Datos para reportes semanales/mensuales
          const stats = empleado.estadisticasPeriodo;

          // Determinar estado general basado en porcentaje de asistencia
          let estadoGeneral = 'Desconocido';
          if (stats) {
            const porcentaje = stats.porcentajeAsistencia;
            if (porcentaje >= 80) {
              estadoGeneral = 'Regular';
            } else if (porcentaje >= 60) {
              estadoGeneral = 'Irregular';
            } else {
              estadoGeneral = 'Crítico';
            }
          }

          return {
            ...datosBase,
            'Días Esperados': stats?.diasEsperados || 0,
            'Días Trabajados': stats?.diasTrabajados || 0,
            'Días Presentes': stats?.diasPresentes || 0,
            'Días con Tardanza': stats?.diasTarde || 0,
            'Días Ausentes': stats?.diasAusentes || 0,
            'Porcentaje de Asistencia': `${stats?.porcentajeAsistencia || 0}%`,
            'Estado General': estadoGeneral
          };
        }
      });


      // Crear workbook y worksheet principal
      const workbook = XLSX.utils.book_new();

      // Información del encabezado del reporte
      const rangoFechas = filtros.fechaInicio === filtros.fechaFin
        ? new Date(filtros.fechaInicio).toLocaleDateString('es-HN')
        : `${new Date(filtros.fechaInicio).toLocaleDateString('es-HN')} - ${new Date(filtros.fechaFin).toLocaleDateString('es-HN')}`;

      const fechaGeneracion = new Date().toLocaleDateString('es-HN');

      // Crear encabezado personalizado según tipo de reporte
      const encabezadosColumnas = tipoActivo === 'diario'
        ? ['No.', 'Nombre Completo', 'Departamento', 'Hora de Entrada', 'Hora de Salida', 'Horas Trabajadas', 'Estado de Asistencia']
        : ['No.', 'Nombre Completo', 'Departamento', 'Días Esperados', 'Días Trabajados', 'Días Presentes', 'Días con Tardanza', 'Días Ausentes', 'Porcentaje de Asistencia', 'Estado General'];

      const encabezado = [
        ['SISAP - SISTEMA DE ASISTENCIA'],
        [`REPORTE ${tipoActivo.toUpperCase()} DE ASISTENCIA`],
        [`Período: ${rangoFechas}`],
        [`Fecha de generación: ${fechaGeneracion}`],
        [`Total de empleados: ${datosReporte.length}`],
        [], // Fila vacía para separar
        // Encabezados de columnas dinámicos
        encabezadosColumnas
      ];

      // Crear hoja con encabezado
      const worksheet = XLSX.utils.aoa_to_sheet(encabezado);

      // Agregar los datos de empleados a partir de la fila 8 (después del encabezado)
      XLSX.utils.sheet_add_json(worksheet, datosExcel, {
        origin: 'A8',
        skipHeader: true
      });

      // Configurar anchos de columnas según tipo de reporte
      const columnWidths = tipoActivo === 'diario'
        ? [
          { wch: 5 },  // No.
          { wch: 30 }, // Nombre Completo
          { wch: 20 }, // Departamento
          { wch: 15 }, // Hora Entrada
          { wch: 15 }, // Hora Salida
          { wch: 15 }, // Horas Trabajadas
          { wch: 18 }  // Estado de Asistencia
        ]
        : [
          { wch: 5 },  // No.
          { wch: 25 }, // Nombre Completo
          { wch: 18 }, // Departamento
          { wch: 12 }, // Días Esperados
          { wch: 12 }, // Días Trabajados
          { wch: 12 }, // Días Presentes
          { wch: 12 }, // Días con Tardanza
          { wch: 12 }, // Días Ausentes
          { wch: 15 }, // Porcentaje de Asistencia
          { wch: 15 }  // Estado General
        ];

      worksheet['!cols'] = columnWidths;

      // Configurar el rango total de la hoja (dinámico según columnas)
      const ultimaFila = 7 + datosExcel.length;
      const ultimaColumna = tipoActivo === 'diario' ? 'G' : 'J'; // G=7 columnas, J=10 columnas
      worksheet['!ref'] = `A1:${ultimaColumna}${ultimaFila}`;

      // Crear hoja de estadísticas
      let totalPresentes, totalTardes, totalAusentes, porcentajeAsistencia;

      if (tipoActivo === 'diario') {
        totalPresentes = datosReporte.filter(e => e.estado === 'presente').length;
        totalTardes = datosReporte.filter(e => e.estado === 'tarde').length;
        totalAusentes = datosReporte.filter(e => e.estado === 'ausente').length;
        porcentajeAsistencia = datosReporte.length > 0 ?
          Math.round(((totalPresentes + totalTardes) / datosReporte.length) * 100) : 0;
      } else {
        totalPresentes = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasPresentes || 0), 0);
        totalTardes = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasTarde || 0), 0);
        totalAusentes = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasAusentes || 0), 0);
        const totalDiasEsperados = datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasEsperados || 0), 0);
        porcentajeAsistencia = totalDiasEsperados > 0 ?
          Math.round(((totalPresentes + totalTardes) / totalDiasEsperados) * 100) : 0;
      }

      const unidadMedida = tipoActivo === 'diario' ? 'Empleados' : 'Días';

      const estadisticas = [
        ['RESUMEN ESTADÍSTICO DEL REPORTE'],
        [`Período analizado: ${rangoFechas}`],
        [],
        ['Concepto', 'Cantidad', 'Porcentaje'],
        [`Total de ${unidadMedida === 'Empleados' ? 'Empleados' : 'Empleados Registrados'}`, datosReporte.length, '100%'],
        [`${unidadMedida} Presentes`, totalPresentes, `${Math.round((totalPresentes / (totalPresentes + totalTardes + totalAusentes)) * 100)}%`],
        [`${unidadMedida} con Tardanza`, totalTardes, `${Math.round((totalTardes / (totalPresentes + totalTardes + totalAusentes)) * 100)}%`],
        [`${unidadMedida} Ausentes`, totalAusentes, `${Math.round((totalAusentes / (totalPresentes + totalTardes + totalAusentes)) * 100)}%`],
        [],
        ['Porcentaje de Asistencia General', `${porcentajeAsistencia}%`],
        ['Generado el', fechaGeneracion]
      ];

      const hojaEstadisticas = XLSX.utils.aoa_to_sheet(estadisticas);
      hojaEstadisticas['!cols'] = [
        { wch: 30 }, // Concepto
        { wch: 15 }, // Cantidad
        { wch: 15 }  // Porcentaje
      ];

      // Agregar las hojas al workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Datos de Asistencia');
      XLSX.utils.book_append_sheet(workbook, hojaEstadisticas, 'Estadísticas');

      // Generar nombre de archivo con timestamp
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const nombreArchivo = `SISAP_Reporte_${tipoActivo}_${timestamp}.xlsx`;

      // Descargar archivo
      XLSX.writeFile(workbook, nombreArchivo);


    } catch (error) {
      console.error("Error exportando Excel:", error);
      alert(`Error al generar el archivo Excel: ${error.message || 'Error desconocido'}. Por favor intente nuevamente.`);
    }
  };

  /**
   * FUNCIONES DE PAGINACIÓN
   * Manejan la navegación entre páginas del reporte
   */
  const irAPagina = async (numeroPagina: number) => {
    if (numeroPagina >= 1 && numeroPagina <= totalPaginas && numeroPagina !== paginaActual) {
      await cargarDatosReporte(numeroPagina, registrosPorPagina);
    }
  };

  const irAPaginaAnterior = () => {
    if (tieneAnteriorPagina) {
      irAPagina(paginaActual - 1);
    }
  };

  const irAPaginaSiguiente = () => {
    if (tieneSiguientePagina) {
      irAPagina(paginaActual + 1);
    }
  };

  const cambiarRegistrosPorPagina = async (nuevoLimite: number) => {
    setRegistrosPorPagina(nuevoLimite);
    setPaginaActual(1); // Resetear a la primera página
    await cargarDatosReporte(1, nuevoLimite);
  };

  /**
   * FUNCIONES PARA MANEJO DE GRÁFICOS
   * Procesan los datos existentes para generar visualizaciones
   */
  const procesarDatosParaGraficos = () => {
    if (datosReporte.length === 0) {
      return;
    }

    setCargandoGraficos(true);

    // Simular tiempo de procesamiento para mostrar loading
    setTimeout(() => {
      let datosCircular: DatosAsistencia;
      let datosPorDepartamento = new Map<string, DatosDepartamento>();

      if (tipoActivo === 'diario') {
        // Para reportes diarios: usar empleado.estado
        const conteoEstados = datosReporte.reduce(
          (acc, empleado) => {
            acc[empleado.estado]++;
            return acc;
          },
          { presente: 0, tarde: 0, ausente: 0 }
        );

        datosCircular = {
          presentes: conteoEstados.presente,
          tardanzas: conteoEstados.tarde,
          ausentes: conteoEstados.ausente
        };

        // Procesar datos por departamento para diarios
        datosReporte.forEach(empleado => {
          const dept = empleado.departamento;

          if (!datosPorDepartamento.has(dept)) {
            datosPorDepartamento.set(dept, {
              nombre: dept,
              presentes: 0,
              tardanzas: 0,
              ausentes: 0,
              total: 0,
              porcentajeAsistencia: 0
            });
          }

          const datosDepto = datosPorDepartamento.get(dept)!;
          datosDepto.total++;

          if (empleado.estado === 'presente') {
            datosDepto.presentes++;
          } else if (empleado.estado === 'tarde') {
            datosDepto.tardanzas++;
          } else {
            datosDepto.ausentes++;
          }
        });
      } else {
        // Para reportes semanales/mensuales: usar estadisticasPeriodo
        let totalPresentes = 0;
        let totalTardanzas = 0;
        let totalAusentes = 0;

        datosReporte.forEach(empleado => {
          const stats = empleado.estadisticasPeriodo;
          if (stats) {
            totalPresentes += stats.diasPresentes;
            totalTardanzas += stats.diasTarde;
            totalAusentes += stats.diasAusentes;

            // Procesar por departamento
            const dept = empleado.departamento;
            if (!datosPorDepartamento.has(dept)) {
              datosPorDepartamento.set(dept, {
                nombre: dept,
                presentes: 0,
                tardanzas: 0,
                ausentes: 0,
                total: 0,
                porcentajeAsistencia: 0
              });
            }

            const datosDepto = datosPorDepartamento.get(dept)!;
            datosDepto.presentes += stats.diasPresentes;
            datosDepto.tardanzas += stats.diasTarde;
            datosDepto.ausentes += stats.diasAusentes;
            datosDepto.total += stats.diasEsperados;
          }
        });

        datosCircular = {
          presentes: totalPresentes,
          tardanzas: totalTardanzas,
          ausentes: totalAusentes
        };
      }

      // Calcular porcentajes de asistencia por departamento
      const datosBarras: DatosDepartamento[] = Array.from(datosPorDepartamento.values()).map(dept => ({
        ...dept,
        porcentajeAsistencia: dept.total > 0
          ? Math.round(((dept.presentes + dept.tardanzas) / dept.total) * 100)
          : 0
      }));

      // Actualizar estados con los datos procesados
      setDatosGraficos({
        circular: datosCircular,
        barras: datosBarras
      });

      setCargandoGraficos(false);
    }, 800);
  };

  const toggleGraficos = () => {
    if (!mostrarGraficos) {
      // Si no están visibles, procesamos y mostramos
      procesarDatosParaGraficos();
      setMostrarGraficos(true);
    } else {
      // Si están visibles, ocultamos
      setMostrarGraficos(false);
    }
  };

  /**
   * FUNCIÓN PARA CAMBIAR TIPO DE REPORTE
   * Navega a la nueva URL y actualiza el estado
   */
  const cambiarTipoReporte = (nuevoTipo: TipoReporte) => {
    if (nuevoTipo === tipoActivo) return;
    // actualizar estado local
    setTipoActivo(nuevoTipo);
    // reset paginación y búsqueda al cambiar tipo
    setPaginaActual(1);
    setRegistrosPorPagina(50);
    setFiltros(prev => ({ ...prev })); // opcional: ajustar fechas si lo deseas aquí
    // navegar a la ruta con el nuevo parámetro para que el useEffect con `tipo` se dispare
    navigate(`/admin/reportes/${nuevoTipo}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 📋 HEADER CON NAVEGACIÓN */}
      <div className="bg-white border-b px-4 md:px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Botón de regreso al dashboard */}
            <Button
              variant="ghost"
              onClick={() => navigate('/admin')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Volver al Dashboard</span>
            </Button>

            <div className="flex items-center gap-3">
              <img src={logo} alt="SISAP" className="h-8 md:h-10 w-auto" />
              <div>
                <h2 className="text-lg md:text-xl font-semibold text-gray-800">
                  Reportes de Asistencia
                </h2>
                <p className="text-sm text-gray-500">
                  Sistema de Gestión - Panel Administrativo
                </p>
              </div>
            </div>
          </div>

          {/* 📊 BOTONES DE EXPORTACIÓN Y GRÁFICOS */}
          <div className="flex items-center gap-2">
            {/* Botón para mostrar/ocultar gráficos */}
            <Button
              variant={mostrarGraficos ? "default" : "outline"}
              size="sm"
              onClick={toggleGraficos}
              disabled={cargandoDatos || datosReporte.length === 0 || cargandoGraficos}
            >
              {cargandoGraficos ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : mostrarGraficos ? (
                <EyeOff className="h-4 w-4 mr-2" />
              ) : (
                <TrendingUp className="h-4 w-4 mr-2" />
              )}
              <span className="hidden sm:inline">
                {cargandoGraficos ? 'Procesando...' : mostrarGraficos ? 'Ocultar Gráficos' : 'Ver Gráficos'}
              </span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={imprimirReporte}
              disabled={cargandoDatos || datosReporte.length === 0 || exportandoPDF}
              title="Imprimir reporte con vista previa"
            >
              {exportandoPDF ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Printer className="h-4 w-4 mr-2" />
              )}
              <span className="hidden sm:inline">
                {exportandoPDF ? "Preparando impresión..." : "Imprimir"}
              </span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportarAExcel}
              disabled={cargandoDatos || datosReporte.length === 0}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Excel</span>
            </Button>
          </div>
        </div>
      </div>

      {/* 📊 CONTENIDO PRINCIPAL */}
      <div className="p-4 md:p-6">
        <div className="max-w-7xl mx-auto space-y-6">

          {/* 🏷️ TABS DE TIPOS DE REPORTE */}
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-blue-600" />
                  <CardTitle>Reportes de Asistencia</CardTitle>
                </div>

                {/* Tabs para cambiar tipo de reporte */}
                <div className="flex bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => cambiarTipoReporte('diario')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${tipoActivo === 'diario'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                      }`}
                  >
                    <Calendar className="h-4 w-4 mr-1.5 inline" />
                    Diario
                  </button>
                  <button
                    onClick={() => cambiarTipoReporte('semanal')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${tipoActivo === 'semanal'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                      }`}
                  >
                    <FileText className="h-4 w-4 mr-1.5 inline" />
                    Semanal
                  </button>
                  <button
                    onClick={() => cambiarTipoReporte('mensual')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${tipoActivo === 'mensual'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                      }`}
                  >
                    <BarChart3 className="h-4 w-4 mr-1.5 inline" />
                    Mensual
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {/* 🔍 SECCIÓN DE FILTROS */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                {/* Filtro de Fecha - Dinámico según tipo de reporte */}
                {tipoActivo === 'diario' ? (
                  // Para reporte diario: solo una fecha
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha del Reporte
                    </label>
                    <input
                      type="date"
                      value={filtros.fechaInicio}
                      onChange={(e) => setFiltros(prev => ({
                        ...prev,
                        fechaInicio: e.target.value,
                        fechaFin: e.target.value // Para diario, ambas fechas son iguales
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                ) : (
                  // Para reportes semanal/mensual: rango de fechas
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Fecha Inicio
                      </label>
                      <input
                        type="date"
                        value={filtros.fechaInicio}
                        onChange={(e) => setFiltros(prev => ({ ...prev, fechaInicio: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Fecha Fin
                      </label>
                      <input
                        type="date"
                        value={filtros.fechaFin}
                        onChange={(e) => setFiltros(prev => ({ ...prev, fechaFin: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </>
                )}

                {/* Filtro de Departamento */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Departamento
                  </label>
                  <select
                    value={filtros.departamento}
                    onChange={(e) => setFiltros(prev => ({ ...prev, departamento: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Todos los departamentos</option>
                    {departamentos.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.nombre}</option>
                    ))}
                  </select>
                </div>

                {/* Filtro de Empleado - Dropdown con Búsqueda */}
                <div className="relative" ref={dropdownRef}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Empleado
                  </label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Buscar empleado..."
                      value={busquedaEmpleado}
                      onChange={(e) => manejarBusquedaEmpleado(e.target.value)}
                      onFocus={() => setMostrarDropdownEmpleados(true)}
                      className="pr-8"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2">
                      {empleadoSeleccionado ? (
                        <button
                          type="button"
                          onClick={limpiarSeleccionEmpleado}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : (
                        <Search className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>

                  {/* Dropdown de resultados */}
                  {mostrarDropdownEmpleados && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {empleados.length === 0 ? (
                        <div className="px-3 py-2 text-gray-500 text-sm">
                          {busquedaEmpleado ? 'No se encontraron empleados' : 'Cargando empleados...'}
                        </div>
                      ) : (
                        <>
                          {/* Opción "Todos los empleados" */}
                          <button
                            type="button"
                            onClick={limpiarSeleccionEmpleado}
                            className="w-full px-3 py-2 text-left hover:bg-gray-100 text-sm border-b"
                          >
                            <Users className="h-4 w-4 inline mr-2" />
                            Todos los empleados
                          </button>

                          {/* Lista de empleados */}
                          {empleados.map((empleado) => (
                            <button
                              key={empleado.id}
                              type="button"
                              onClick={() => seleccionarEmpleado(empleado)}
                              className="w-full px-3 py-2 text-left hover:bg-gray-100 text-sm"
                            >
                              {empleado.nombreCompleto}
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 📊 SECCIÓN DE GRÁFICOS */}
              {mostrarGraficos && (
                <div className="mt-6">
                  {cargandoGraficos ? (
                    // Estado de carga para gráficos
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {[1, 2].map(i => (
                        <div key={i} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                          <div className="animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                            <div className="h-64 bg-gray-200 rounded"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    // Gráficos renderizados
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="graficos-contenedor">
                      {/* Gráfico circular de distribución */}
                      {datosGraficos.circular && (
                        <div id="grafico-circular">
                          <GraficoCircularAsistencia
                            datos={datosGraficos.circular}
                            titulo="Distribución General de Asistencia"
                            altura={350}
                          />
                        </div>
                      )}

                      {/* Gráfico de barras por departamentos */}
                      {datosGraficos.barras && datosGraficos.barras.length > 1 && (
                        <div id="grafico-barras">
                          <GraficoBarrasDepartamentos
                            datos={datosGraficos.barras}
                            titulo="Comparación por Departamentos"
                            altura={350}
                            tipoVisualizacion="apilado"
                          />
                        </div>
                      )}

                      {/* Mensaje cuando hay un solo departamento */}
                      {datosGraficos.barras && datosGraficos.barras.length === 1 && (
                        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex items-center justify-center">
                          <div className="text-center text-gray-500">
                            <Building className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                            <p className="font-medium mb-2">Un solo departamento</p>
                            <p className="text-sm">El gráfico de comparación aparecerá con múltiples departamentos</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 📊 TABLA DE RESULTADOS */}
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="font-semibold">Empleado</TableHead>
                      <TableHead className="font-semibold">Departamento</TableHead>
                      {tipoActivo === 'diario' ? (
                        // Columnas para reporte diario
                        <>
                          <TableHead className="font-semibold">Hora Entrada</TableHead>
                          <TableHead className="font-semibold">Hora Salida</TableHead>
                          <TableHead className="font-semibold">Horas Trabajadas</TableHead>
                        </>
                      ) : (
                        // Columnas para reportes semanales/mensuales
                        <>
                          <TableHead className="font-semibold">Días Trabajados</TableHead>
                          <TableHead className="font-semibold">Presentes</TableHead>
                          <TableHead className="font-semibold">Tardanzas</TableHead>
                          <TableHead className="font-semibold">Ausencias</TableHead>
                          <TableHead className="font-semibold">% Asistencia</TableHead>
                        </>
                      )}
                      {tipoActivo === 'diario' && (
                        <TableHead className="font-semibold">Estado</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cargandoDatos ? (
                      <TableRow>
                        <TableCell colSpan={tipoActivo === 'diario' ? 6 : 7} className="text-center py-8">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                          <p className="text-gray-500">Cargando reporte...</p>
                        </TableCell>
                      </TableRow>
                    ) : datosReporte.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={tipoActivo === 'diario' ? 6 : 7} className="text-center py-8">
                          <p className="text-gray-500">
                            No hay datos disponibles para los filtros seleccionados
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      datosReporte.map((empleado) => (
                        <TableRow key={empleado.id} className="hover:bg-gray-50">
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
                          {tipoActivo === 'diario' ? (
                            // Datos para reporte diario
                            <>
                              <TableCell>{empleado.horaEntrada || '--:--'}</TableCell>
                              <TableCell>{empleado.horaSalida || '--:--'}</TableCell>
                              <TableCell>{empleado.horasTrabajadas || '--'}</TableCell>
                            </>
                          ) : (
                            // Datos para reportes semanales/mensuales
                            <>
                              <TableCell className="text-center">
                                <span className="font-semibold text-blue-700">
                                  {empleado.estadisticasPeriodo?.diasTrabajados || 0}/{empleado.estadisticasPeriodo?.diasEsperados || 0}
                                </span>
                              </TableCell>
                              <TableCell className="text-center text-green-700 font-medium">
                                {empleado.estadisticasPeriodo?.diasPresentes || 0}
                              </TableCell>
                              <TableCell className="text-center text-yellow-700 font-medium">
                                {empleado.estadisticasPeriodo?.diasTarde || 0}
                              </TableCell>
                              <TableCell className="text-center text-red-700 font-medium">
                                {empleado.estadisticasPeriodo?.diasAusentes || 0}
                              </TableCell>
                              <TableCell className="text-center">
                                <span className={`font-semibold ${(empleado.estadisticasPeriodo?.porcentajeAsistencia || 0) >= 80
                                  ? 'text-green-700'
                                  : (empleado.estadisticasPeriodo?.porcentajeAsistencia || 0) >= 60
                                    ? 'text-yellow-700'
                                    : 'text-red-700'
                                  }`}>
                                  {empleado.estadisticasPeriodo?.porcentajeAsistencia || 0}%
                                </span>
                              </TableCell>
                            </>
                          )}

                          {tipoActivo === 'diario' && (
                            <TableCell>{getEstadoBadge(empleado.estado)}</TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* 📄 CONTROLES DE PAGINACIÓN */}
              {!cargandoDatos && totalPaginas > 1 && (
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  {/* Información de registros */}
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span>
                      Mostrando {((paginaActual - 1) * registrosPorPagina) + 1}-{Math.min(paginaActual * registrosPorPagina, totalRegistros)} de {totalRegistros} registros
                    </span>

                    {/* Selector de registros por página */}
                    <div className="flex items-center gap-2">
                      <span>Mostrar:</span>
                      <select
                        value={registrosPorPagina}
                        onChange={(e) => cambiarRegistrosPorPagina(Number(e.target.value))}
                        className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                        <option value={200}>200</option>
                      </select>
                      <span>por página</span>
                    </div>
                  </div>

                  {/* Botones de navegación */}
                  <div className="flex items-center gap-2">
                    {/* Botón primera página */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => irAPagina(1)}
                      disabled={!tieneAnteriorPagina || cargandoDatos}
                    >
                      ‹‹
                    </Button>

                    {/* Botón página anterior */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={irAPaginaAnterior}
                      disabled={!tieneAnteriorPagina || cargandoDatos}
                    >
                      ‹
                    </Button>

                    {/* Información de página actual */}
                    <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded text-sm">
                      <span>Página</span>
                      <input
                        type="number"
                        min="1"
                        max={totalPaginas}
                        value={paginaActual}
                        onChange={(e) => {
                          const pagina = Number(e.target.value);
                          if (pagina >= 1 && pagina <= totalPaginas) {
                            irAPagina(pagina);
                          }
                        }}
                        className="w-12 px-1 text-center border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <span>de {totalPaginas}</span>
                    </div>

                    {/* Botón página siguiente */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={irAPaginaSiguiente}
                      disabled={!tieneSiguientePagina || cargandoDatos}
                    >
                      ›
                    </Button>

                    {/* Botón última página */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => irAPagina(totalPaginas)}
                      disabled={!tieneSiguientePagina || cargandoDatos}
                    >
                      ››
                    </Button>
                  </div>
                </div>
              )}

              {/* 📈 RESUMEN DE ESTADÍSTICAS */}
              {!cargandoDatos && datosReporte.length > 0 && (
                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                  {tipoActivo === 'diario' ? (
                    // Estadísticas para reportes diarios
                    <>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <p className="text-sm text-green-700">Presentes</p>
                        <p className="text-2xl font-bold text-green-800">
                          {datosReporte.filter(e => e.estado === 'presente').length}
                        </p>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <p className="text-sm text-yellow-700">Tardanzas</p>
                        <p className="text-2xl font-bold text-yellow-800">
                          {datosReporte.filter(e => e.estado === 'tarde').length}
                        </p>
                      </div>
                      <div className="bg-red-50 p-4 rounded-lg">
                        <p className="text-sm text-red-700">Ausentes</p>
                        <p className="text-2xl font-bold text-red-800">
                          {datosReporte.filter(e => e.estado === 'ausente').length}
                        </p>
                      </div>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <p className="text-sm text-blue-700">Total</p>
                        <p className="text-2xl font-bold text-blue-800">
                          {datosReporte.length}
                        </p>
                      </div>
                    </>
                  ) : (
                    // Estadísticas para reportes semanales/mensuales (días acumulados)
                    <>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <p className="text-sm text-green-700">Días Presentes</p>
                        <p className="text-2xl font-bold text-green-800">
                          {datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasPresentes || 0), 0)}
                        </p>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <p className="text-sm text-yellow-700">Días con Tardanza</p>
                        <p className="text-2xl font-bold text-yellow-800">
                          {datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasTarde || 0), 0)}
                        </p>
                      </div>
                      <div className="bg-red-50 p-4 rounded-lg">
                        <p className="text-sm text-red-700">Días Ausentes</p>
                        <p className="text-2xl font-bold text-red-800">
                          {datosReporte.reduce((sum, e) => sum + (e.estadisticasPeriodo?.diasAusentes || 0), 0)}
                        </p>
                      </div>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <p className="text-sm text-blue-700">Empleados</p>
                        <p className="text-2xl font-bold text-blue-800">
                          {datosReporte.length}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}