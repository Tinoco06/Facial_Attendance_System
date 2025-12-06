import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { storageService } from '@/services/storageService';

interface SessionTimeoutOptions {
  timeout?: number; // Tiempo en minutos
  onTimeout?: () => void;
  warningTime?: number; // Tiempo de advertencia en minutos
  onWarning?: () => void;
}

export const useSessionTimeout = (options: SessionTimeoutOptions = {}) => {
  const {
    timeout = 15, // 15 minutos por defecto
    onTimeout,
    warningTime = 2, // Advertir 2 minutos antes
    onWarning
  } = options;

  const navigate = useNavigate();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Limpiar sesion usando storageService centralizado
  const handleTimeout = () => {
    storageService.clearAuth();

    if (onTimeout) {
      onTimeout();
    } else {
      navigate('/', { replace: true });
    }
  };

  // Mostrar advertencia
  const handleWarning = () => {
    if (onWarning) {
      onWarning();
    }
  };

  // Resetear timer de inactividad
  const resetTimer = () => {
    lastActivityRef.current = Date.now();

    // Limpiar timers existentes
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current);
    }

    // Timer de advertencia
    const warningMs = (timeout - warningTime) * 60 * 1000;
    if (warningMs > 0) {
      warningTimeoutRef.current = setTimeout(handleWarning, warningMs);
    }

    // Timer de expiración
    const timeoutMs = timeout * 60 * 1000;
    timeoutRef.current = setTimeout(handleTimeout, timeoutMs);
  };

  // Eventos que indican actividad del usuario
  const activityEvents = [
    'mousedown',
    'mousemove', 
    'keypress',
    'scroll',
    'touchstart',
    'click'
  ];

  useEffect(() => {
    // Verificar autenticacion usando storageService centralizado
    const token = storageService.getToken();
    if (!token) {
      navigate('/', { replace: true });
      return;
    }

    // Inicializar timer
    resetTimer();

    // Agregar listeners de actividad
    const handleActivity = () => {
      // Evitar resetear demasiado frecuentemente (throttling)
      const now = Date.now();
      if (now - lastActivityRef.current > 1000) { // Mínimo 1 segundo entre resets
        resetTimer();
      }
    };

    activityEvents.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (warningTimeoutRef.current) {
        clearTimeout(warningTimeoutRef.current);
      }

      activityEvents.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
    };
  }, [navigate, timeout, warningTime]);

  return { resetTimer };
};