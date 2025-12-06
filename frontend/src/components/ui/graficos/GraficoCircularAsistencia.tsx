import React from 'react';
import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import type { ChartOptions } from 'chart.js';

// Registrar componentes necesarios de Chart.js
ChartJS.register(ArcElement, Tooltip, Legend);

// Interfaces para tipado TypeScript
interface DatosAsistencia {
  presentes: number;
  tardanzas: number;
  ausentes: number;
}

interface PropiedadesGraficoCircular {
  datos: DatosAsistencia;
  titulo?: string;
  mostrarLeyenda?: boolean;
  altura?: number;
}

// Configuración de colores para consistencia visual
const COLORES_ASISTENCIA = {
  presentes: '#22c55e',
  tardanzas: '#f59e0b',
  ausentes: '#ef4444'
};

const COLORES_FONDO = {
  presentes: 'rgba(34, 197, 94, 0.8)',
  tardanzas: 'rgba(245, 158, 11, 0.8)',
  ausentes: 'rgba(239, 68, 68, 0.8)'
};

/**
 * Componente de gráfico circular para mostrar distribución de asistencia
 * Toma datos de asistencia y los visualiza en un gráfico circular interactivo
 */
const GraficoCircularAsistencia: React.FC<PropiedadesGraficoCircular> = ({
  datos,
  titulo = "Distribución de Asistencia",
  mostrarLeyenda = true,
  altura = 300
}) => {

  // Calcular total de empleados
  const totalEmpleados = datos.presentes + datos.tardanzas + datos.ausentes;

  // Mostrar estado vacío si no hay datos
  if (totalEmpleados === 0) {
    return (
      <div
        className="flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300"
        style={{ height: altura }}
      >
        <div className="text-center text-gray-500">
          <p className="font-medium">No hay datos para mostrar</p>
          <p className="text-sm">Selecciona un período con registros de asistencia</p>
        </div>
      </div>
    );
  }

  // Configuración de datos para Chart.js
  const datosGrafico = {
    labels: ['Presentes', 'Tardanzas', 'Ausentes'],
    datasets: [
      {
        label: 'Empleados',
        data: [datos.presentes, datos.tardanzas, datos.ausentes],
        backgroundColor: [
          COLORES_FONDO.presentes,
          COLORES_FONDO.tardanzas,
          COLORES_FONDO.ausentes,
        ],
        borderColor: [
          COLORES_ASISTENCIA.presentes,
          COLORES_ASISTENCIA.tardanzas,
          COLORES_ASISTENCIA.ausentes,
        ],
        borderWidth: 2,
        hoverBorderWidth: 3,
        hoverBackgroundColor: [
          COLORES_ASISTENCIA.presentes,
          COLORES_ASISTENCIA.tardanzas,
          COLORES_ASISTENCIA.ausentes,
        ],
      },
    ],
  };

  // Opciones de configuración del gráfico
  const opciones: ChartOptions<'pie'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: mostrarLeyenda,
        position: 'bottom' as const,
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
          // Personalizar contenido del tooltip con cantidad y porcentaje
          label: function (context) {
            const valor = context.parsed;
            const porcentaje = ((valor / totalEmpleados) * 100).toFixed(1);
            return `${context.label}: ${valor} empleados (${porcentaje}%)`;
          },
          // Agregar total de empleados al tooltip
          afterBody: function () {
            return [`Total: ${totalEmpleados} empleados`];
          }
        }
      },
    },
    animation: {
      animateRotate: true,
      animateScale: true,
      duration: 1000,
    },
    interaction: {
      intersect: false,
      mode: 'point' as const,
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      {/* Título del gráfico */}
      {titulo && (
        <div className="mb-4 text-center">
          <h3 className="text-lg font-semibold text-gray-800">
            {titulo}
          </h3>
        </div>
      )}

      {/* Contenedor del gráfico */}
      <div style={{ height: altura }}>
        <Pie data={datosGrafico} options={opciones} />
      </div>

      {/* Resumen numérico debajo del gráfico */}
      <div className="mt-4 grid grid-cols-3 gap-4 text-center text-sm">
        <div className="flex flex-col">
          <div className="flex items-center justify-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: COLORES_ASISTENCIA.presentes }}
            ></div>
            <span className="font-medium text-green-700">Presentes</span>
          </div>
          <span className="text-lg font-bold text-green-800">{datos.presentes}</span>
        </div>

        <div className="flex flex-col">
          <div className="flex items-center justify-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: COLORES_ASISTENCIA.tardanzas }}
            ></div>
            <span className="font-medium text-yellow-700">Tardanzas</span>
          </div>
          <span className="text-lg font-bold text-yellow-800">{datos.tardanzas}</span>
        </div>

        <div className="flex flex-col">
          <div className="flex items-center justify-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: COLORES_ASISTENCIA.ausentes }}
            ></div>
            <span className="font-medium text-red-700">Ausentes</span>
          </div>
          <span className="text-lg font-bold text-red-800">{datos.ausentes}</span>
        </div>
      </div>
    </div>
  );
};

export default GraficoCircularAsistencia;
export type { DatosAsistencia, PropiedadesGraficoCircular };