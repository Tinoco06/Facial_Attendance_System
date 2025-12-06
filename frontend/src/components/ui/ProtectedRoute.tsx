import { Navigate } from 'react-router-dom';
import { ReactNode } from 'react';
import { SessionTimeoutWrapper } from '../SessionTimeoutWrapper';
import { storageService } from '@/services/storageService';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: string;
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  // Verificar autenticacion usando storageService centralizado
  const token = storageService.getToken();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  // Obtener datos de usuario usando storageService
  const usuario = storageService.getUser();

  if (!usuario) {
    // Limpiar token invalido
    storageService.clearAuth();
    return <Navigate to="/" replace />;
  }

  // Verificar rol especifico si es requerido
  if (requiredRole && usuario.empleado?.cargo !== requiredRole) {
    return <Navigate to="/menu" replace />;
  }

  return (
    <SessionTimeoutWrapper>
      {children}
    </SessionTimeoutWrapper>
  );
};

export const AdminRoute = ({ children }: { children: ReactNode }) => {
  // Verificar autenticacion usando storageService centralizado
  const token = storageService.getToken();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  // Obtener datos de usuario usando storageService
  const usuario = storageService.getUser();

  if (!usuario) {
    storageService.clearAuth();
    return <Navigate to="/" replace />;
  }

  // Verificar que el usuario tenga rol de administrador
  if (!usuario || usuario.rol !== 'Administrador') {
    return <Navigate to="/menu" replace />;
  }

  return (
    <SessionTimeoutWrapper>
      {children}
    </SessionTimeoutWrapper>
  );
};