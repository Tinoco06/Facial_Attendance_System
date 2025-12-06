/**
 * Componente reutilizable para mostrar la fortaleza de una contraseña
 * Utilizado en formularios de registro y recuperacion de password
 */

import { CheckCircle } from "lucide-react";

interface PasswordStrengthMeterProps {
  password: string;
  showRequirements?: boolean;
  className?: string;
}

/**
 * Calcula la fortaleza de la contraseña basandose en criterios de seguridad
 * @param password - Contraseña a evaluar
 * @returns Nivel de fortaleza (0-4)
 */
const calculatePasswordStrength = (password: string): number => {
  let strength = 0;
  if (password.length >= 12) strength += 1;
  if (/[A-Z]/.test(password)) strength += 1;
  if (/[a-z]/.test(password)) strength += 1;
  if (/\d/.test(password)) strength += 1;

  return strength;
};

/**
 * Obtiene el texto y color segun el nivel de fortaleza
 * @param strength - Nivel de fortaleza (0-4)
 * @returns Objeto con texto y clase de color
 */
const getPasswordStrengthInfo = (strength: number) => {
  switch (strength) {
    case 0:
    case 1:
      return { text: "Muy débil", color: "text-red-600" };
    case 2:
      return { text: "Débil", color: "text-orange-600" };
    case 3:
      return { text: "Fuerte", color: "text-blue-600" };
    case 4:
      return { text: "Muy fuerte", color: "text-green-600" };
    default:
      return { text: "", color: "" };
  }
};

/**
 * Componente PasswordStrengthMeter
 * Muestra una barra de progreso visual que indica la fortaleza de la contraseña
 * Opcionalmente muestra los requisitos de seguridad con checkmarks
 */
export const PasswordStrengthMeter = ({
  password,
  showRequirements = false,
  className = ""
}: PasswordStrengthMeterProps) => {
  const strength = calculatePasswordStrength(password);
  const strengthInfo = getPasswordStrengthInfo(strength);

  // No mostrar nada si no hay contraseña
  if (!password) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Barra de progreso segmentada */}
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1 flex-1 rounded-full transition-colors ${
              level <= strength
                ? strength <= 2
                  ? "bg-red-500"
                  : strength === 3
                  ? "bg-blue-500"
                  : "bg-green-500"
                : "bg-gray-200"
            }`}
          />
        ))}
      </div>

      {/* Texto de fortaleza */}
      <p className={`text-xs font-medium ${strengthInfo.color}`}>
        {strengthInfo.text}
      </p>

      {/* Requisitos opcionales */}
      {showRequirements && (
        <div className="space-y-1 mt-2">
          <p className="text-xs font-medium text-gray-700">Requisitos:</p>
          <div className="flex items-center gap-1 text-xs">
            <CheckCircle
              className={`h-3 w-3 ${
                password.length >= 12 ? "text-green-600" : "text-gray-400"
              }`}
            />
            <span className={password.length >= 12 ? "text-green-600" : "text-gray-600"}>
              Mínimo 12 caracteres
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <CheckCircle
              className={`h-3 w-3 ${
                /[A-Z]/.test(password) ? "text-green-600" : "text-gray-400"
              }`}
            />
            <span className={/[A-Z]/.test(password) ? "text-green-600" : "text-gray-600"}>
              Al menos una mayúscula
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <CheckCircle
              className={`h-3 w-3 ${
                /[a-z]/.test(password) ? "text-green-600" : "text-gray-400"
              }`}
            />
            <span className={/[a-z]/.test(password) ? "text-green-600" : "text-gray-600"}>
              Al menos una minúscula
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <CheckCircle
              className={`h-3 w-3 ${
                /\d/.test(password) ? "text-green-600" : "text-gray-400"
              }`}
            />
            <span className={/\d/.test(password) ? "text-green-600" : "text-gray-600"}>
              Al menos un número
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

// Exportar funciones auxiliares para uso externo si es necesario
export { calculatePasswordStrength, getPasswordStrengthInfo };
