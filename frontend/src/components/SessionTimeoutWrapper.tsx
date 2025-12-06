import React, { useState } from 'react';
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { Button } from "@/components/ui/shadcn/button";
import { useSessionTimeout } from "@/hooks/useSessionTimeout";
import { Clock, AlertTriangle } from "lucide-react";

interface SessionTimeoutWrapperProps {
  children: React.ReactNode;
}

export const SessionTimeoutWrapper: React.FC<SessionTimeoutWrapperProps> = ({ children }) => {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingTime, setRemainingTime] = useState(2);

  const { resetTimer } = useSessionTimeout({
    timeout: 15, // 15 minutos
    warningTime: 2, // Advertir 2 minutos antes
    onWarning: () => {
      setShowWarning(true);
      setRemainingTime(2);
      
      // Countdown para el tiempo restante
      const interval = setInterval(() => {
        setRemainingTime(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 60000); // Actualizar cada minuto
    },
    onTimeout: () => {
      setShowWarning(false);
      // El hook ya maneja la limpieza y redirección
    }
  });

  const handleContinueSession = () => {
    setShowWarning(false);
    setRemainingTime(2);
    resetTimer();
  };

  return (
    <>
      {children}
      
      {/* Advertencia de sesión próxima a expirar */}
      {showWarning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
          <div className="bg-white rounded-lg p-6 m-4 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
              <h3 className="text-lg font-semibold text-gray-900">
                Sesión por Expirar
              </h3>
            </div>
            
            <Alert className="mb-4 border-amber-200 bg-amber-50">
              <Clock className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                Tu sesión expirará en <strong>{remainingTime} minuto{remainingTime !== 1 ? 's' : ''}</strong> por inactividad.
                ¿Deseas continuar?
              </AlertDescription>
            </Alert>

            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowWarning(false)}
                className="text-gray-600"
              >
                Cerrar Sesión
              </Button>
              <Button
                onClick={handleContinueSession}
                className="bg-[#EC2028] hover:bg-[#000000]"
              >
                <Clock className="mr-2 h-4 w-4" />
                Continuar Sesión
              </Button>
            </div>

            <div className="mt-4 text-xs text-gray-500 text-center">
              SISAP - Sistema Integral de Asistencia Personal
            </div>
          </div>
        </div>
      )}
    </>
  );
};