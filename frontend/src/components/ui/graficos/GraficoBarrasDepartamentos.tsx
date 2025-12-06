import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import type { ChartOptions } from 'chart.js';

// Registrar componentes necesarios de Chart.js para gráficos de barras
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Interfaces para tipado TypeScript
interface DatosDepartamento {
  nombre: string;
  presentes: number;
  tardanzas: number;
  ausentes: number;
  total: number;
  porcentajeAsistencia: number;
}

interface PropiedadesGraficoBarras {
  datos: DatosDepartamento[];
  titulo?: string;
  mostrarLeyenda?: boolean;
  altura?: number;
  tipoVisualizacion?: 'apilado' | 'agrupado' | 'porcentaje';
}

// Colores consistentes para los estados de asistencia
const COLORES_ESTADOS = {
  presentes: 'rgba(34, 197, 94, 0.8)',
  tardanzas: 'rgba(245, 158, 11, 0.8)',
  ausentes: 'rgba(239, 68, 68, 0.8)'
};

const COLORES_BORDE = {
  presentes: 'rgb(34, 197, 94)',
  tardanzas: 'rgb(245, 158, 11)',
  ausentes: 'rgb(239, 68, 68)'
};

/**
 * Componente de gráfico de barras para comparar asistencia por departamentos
 * Permite visualizar datos de múltiples departamentos de forma comparativa
 */
const GraficoBarrasDepartamentos: React.FC<PropiedadesGraficoBarras> = ({
  datos,
  titulo = "Asistencia por Departamentos",
  mostrarLeyenda = true,
  altura = 400,
  tipoVisualizacion = 'apilado'
}) => {

  // Validar si hay datos para mostrar
  if (!datos || datos.length === 0) {
    return (
      <div
        className="flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
        style={{ height: altura }}
      >
        <div className="text-center text-gray-500">
          <p className="font-medium">No hay datos por departamento</p>
          <p className="text-sm">Los datos aparecerán cuando haya registros de múltiples departamentos</p>
        </div>
      </div>
    );
  }

  // Extraer nombres de departamentos para las etiquetas del eje X
  const nombresDepartamentos = datos.map(dept => dept.nombre);

  // Configurar datasets según el tipo de visualización
  let datasets;

  if (tipoVisualizacion === 'porcentaje') {
    // Mostrar solo porcentajes de asistencia
    datasets = [
      {
        label: 'Porcentaje de Asistencia',
        data: datos.map(dept => dept.porcentajeAsistencia),
        backgroundColor: datos.map(dept => {
          // Color dinámico basado en el porcentaje de asistencia
          if (dept.porcentajeAsistencia >= 90) return 'rgba(34, 197, 94, 0.8)';
          if (dept.porcentajeAsistencia >= 70) return 'rgba(245, 158, 11, 0.8)';
          return 'rgba(239, 68, 68, 0.8)';
        }),
        borderColor: datos.map(dept => {
          if (dept.porcentajeAsistencia >= 90) return 'rgb(34, 197, 94)';
          if (dept.porcentajeAsistencia >= 70) return 'rgb(245, 158, 11)';
          return 'rgb(239, 68, 68)';
        }),
        borderWidth: 2,
      }
    ];
  } else {
    // Mostrar presentes, tardanzas y ausentes
    datasets = [
      {
        label: 'Presentes',
        data: datos.map(dept => dept.presentes),
        backgroundColor: COLORES_ESTADOS.presentes,
        borderColor: COLORES_BORDE.presentes,
        borderWidth: 2,
      },
      {
        label: 'Tardanzas',
        data: datos.map(dept => dept.tardanzas),
        backgroundColor: COLORES_ESTADOS.tardanzas,
        borderColor: COLORES_BORDE.tardanzas,
        borderWidth: 2,
      },
      {
        label: 'Ausentes',
        data: datos.map(dept => dept.ausentes),
        backgroundColor: COLORES_ESTADOS.ausentes,
        borderColor: COLORES_BORDE.ausentes,
        borderWidth: 2,
      }
    ];
  }

  // Configuración de datos para Chart.js
  const datosGrafico = {
    labels: nombresDepartamentos,
    datasets: datasets,
  };

  // Configuración de opciones del gráfico
  const opciones: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        // Configuración del eje X (departamentos)
        title: {
          display: true,
          text: 'Departamentos',
          font: {
            size: 14,
            weight: 'bold',
          },
        },
        grid: {
          display: false, // Ocultar líneas de grid vertical
        },
        // Configurar apilado si es necesario
        ...(tipoVisualizacion === 'apilado' && { stacked: true }),
      },
      y: {
        // Configuración del eje Y (valores)
        beginAtZero: true,
        title: {
          display: true,
          text: tipoVisualizacion === 'porcentaje' ? 'Porcentaje de Asistencia (%)' : 'Cantidad de Empleados',
          font: {
            size: 14,
            weight: 'bold',
          },
        },
        max: tipoVisualizacion === 'porcentaje' ? 100 : undefined,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)', // Líneas de grid horizontal suaves
        },
        // Configurar apilado si es necesario
        ...(tipoVisualizacion === 'apilado' && { stacked: true }),
      },
    },
    plugins: {
      legend: {
        display: mostrarLeyenda,
        position: 'top' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            size: 12,
            family: 'Inter, sans-serif',
          },
        },
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#ffffff',
        borderWidth: 1,
        cornerRadius: 6,
        padding: 12,
        callbacks: {
          // Personalizar tooltips con información detallada
          label: function (context) {
            const indice = context.dataIndex;
            const departamento = datos[indice];

            if (tipoVisualizacion === 'porcentaje') {
              return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`;
            } else {
              const valor = context.parsed.y;
              const porcentaje = departamento.total > 0
                ? ((valor / departamento.total) * 100).toFixed(1)
                : '0';
              return `${context.dataset.label}: ${valor} empleados (${porcentaje}%)`;
            }
          },
          // Agregar información adicional al tooltip
          afterBody: function (tooltipItems) {
            const indice = tooltipItems[0].dataIndex;
            const departamento = datos[indice];
            return [
              `Total empleados: ${departamento.total}`,
              `Asistencia general: ${departamento.porcentajeAsistencia.toFixed(1)}%`
            ];
          }
        }
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeOutQuart',
    },
    interaction: {
      intersect: false,
      mode: 'index' as const,
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      {/* Título y controles del gráfico */}
      {titulo && (
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">
            {titulo}
          </h3>
        </div>
      )}

      {/* Contenedor del gráfico */}
      <div style={{ height: altura }}>
        <Bar data={datosGrafico} options={opciones} />
      </div>

      {/* Resumen estadístico por departamento */}
      <div className="mt-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Resumen por Departamento:</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {datos.map((dept, indice) => (
            <div key={indice} className="bg-gray-50 p-3 rounded-lg">
              <div className="font-medium text-gray-800 mb-1">{dept.nombre}</div>
              <div className="text-sm text-gray-600">
                <div>Total: {dept.total} empleados</div>
                <div>Asistencia: {dept.porcentajeAsistencia.toFixed(1)}%</div>
                <div className="flex gap-4 mt-1">
                  <span className="text-green-600">P: {dept.presentes}</span>
                  <span className="text-yellow-600">T: {dept.tardanzas}</span>
                  <span className="text-red-600">A: {dept.ausentes}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GraficoBarrasDepartamentos;
export type { DatosDepartamento, PropiedadesGraficoBarras };