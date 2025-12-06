import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { LoginForm } from "@/components/ui/login-form";
import MenuPage from "@/components/ui/MenuPage";
import AdminDashboard from "@/components/ui/AdminDashboard";
import RegistroEmailPage from "@/components/ui/RegistroEmailPage";
import RegistroCodigoPage from "@/components/ui/RegistroCodigoPage";
import RegistroPasswordPage from "@/components/ui/RegistroPasswordPage";
import RegistroDatosPage from "@/components/ui/RegistroDatosPage";
import RegistroFacialPage from "@/components/ui/RegistroFacialPage";
import RegistroAsistenciaPage from "@/components/ui/RegistroAsistenciaPage";
import ProfilePage from "@/components/ui/ProfilePage";
import ConfiguracionPage from "@/components/ui/ConfiguracionPage";
import ReportesPage from "@/components/ui/ReportesPage";
import GestionEmpleadosPage from "@/components/ui/GestionEmpleadosPage";
import RecuperarPasswordPage from "@/components/ui/RecuperarPasswordPage";
import RecuperarVerificarPinPage from "@/components/ui/RecuperarVerificarPinPage";
import RecuperarNuevaPasswordPage from "@/components/ui/RecuperarNuevaPasswordPage";
import SolicitarPinAsistenciaPage from "@/components/ui/SolicitarPinAsistenciaPage";
import VerificarPinAsistenciaPage from "@/components/ui/VerificarPinAsistenciaPage";
import MisRegistrosPage from "@/components/ui/MisRegistrosPage";
import { ProtectedRoute, AdminRoute } from "@/components/ui/ProtectedRoute";

function App() {
  return (
    <Router>
      <Routes>
        {/* Login */}
        <Route path="/" element={
          <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
            <div className="w-full max-w-sm md:max-w-3xl">
              <LoginForm />
            </div>
          </div>
        } />

        {/* Employee Routes */}
        <Route path="/menu" element={
          <ProtectedRoute>
            <MenuPage />
          </ProtectedRoute>
        } />
        <Route path="/asistencia" element={
          <ProtectedRoute>
            <RegistroAsistenciaPage />
          </ProtectedRoute>
        } />
        <Route path="/registro-asistencia" element={
          <ProtectedRoute>
            <RegistroAsistenciaPage />
          </ProtectedRoute>
        } />
        <Route path="/asistencia/solicitar-pin" element={
          <ProtectedRoute>
            <SolicitarPinAsistenciaPage />
          </ProtectedRoute>
        } />
        <Route path="/asistencia/verificar-pin" element={
          <ProtectedRoute>
            <VerificarPinAsistenciaPage />
          </ProtectedRoute>
        } />
        <Route path="/perfil" element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        } />
        <Route path="/mis-registros" element={
          <ProtectedRoute>
            <MisRegistrosPage />
          </ProtectedRoute>
        } />

        {/* Registration Routes */}
        <Route path="/registro" element={<RegistroEmailPage />} />
        <Route path="/registro/codigo" element={<RegistroCodigoPage />} />
        <Route path="/registro/password" element={<RegistroPasswordPage />} />
        <Route path="/registro/datos" element={<RegistroDatosPage />} />
        <Route path="/registro/facial" element={<RegistroFacialPage />} />

        {/* Password Recovery Routes */}
        <Route path="/recuperar-password" element={<RecuperarPasswordPage />} />
        <Route path="/recuperar/verificar-pin" element={<RecuperarVerificarPinPage />} />
        <Route path="/recuperar/nueva-password" element={<RecuperarNuevaPasswordPage />} />

        {/* Admin Routes */}
        <Route path="/admin" element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        } />
        <Route path="/admin/dashboard" element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        } />
        <Route path="/admin/configuracion" element={
          <AdminRoute>
            <ConfiguracionPage />
          </AdminRoute>
        } />
        
        {/* Admin Reports Routes */}
        <Route path="/admin/reportes/:tipo" element={
          <AdminRoute>
            <ReportesPage />
          </AdminRoute>
        } />
        
        {/* Admin Employee Management Route */}
        <Route path="/admin/empleados" element={
          <AdminRoute>
            <GestionEmpleadosPage />
          </AdminRoute>
        } />
        
        {/* Redirect unknown routes to login */}
        <Route path="*" element={
          <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
            <div className="w-full max-w-sm md:max-w-3xl">
              <LoginForm />
            </div>
          </div>
        } />
      </Routes>
    </Router>
  );
}

export default App;
