import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/shadcn/card";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { ArrowLeft, Mail, Loader2, Clock, User, CalendarDays } from "lucide-react";
import { apiService } from "@/services/api";
import { storageService } from "@/services/storageService";
import { formatearHoraActual, formatearFechaLarga } from "@/utils/dateUtils";
import logo from "@/assets/logo.png";

export default function SolicitarPinAsistenciaPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [usuario, setUsuario] = useState<any>(null);
  const [horaActual, setHoraActual] = useState("");
  const [fechaActual, setFechaActual] = useState("");

  // Cargar datos del usuario usando storageService centralizado
  useEffect(() => {
    const usuario = storageService.getUser();
    if (usuario) {
      setUsuario(usuario);
    } else {
      navigate('/');
    }
  }, [navigate]);

  // Actualizar fecha y hora cada segundo usando utilidades centralizadas
  useEffect(() => {
    const actualizarTiempo = () => {
      const ahora = new Date();
      setHoraActual(formatearHoraActual(ahora));
      setFechaActual(formatearFechaLarga(ahora));
    };

    actualizarTiempo();
    const intervalo = setInterval(actualizarTiempo, 1000);

    return () => clearInterval(intervalo);
  }, []);

  const handleSolicitarPin = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiService.solicitarPinAsistencia();
      
      // Redirigir a la página de verificación de PIN con datos
      navigate("/asistencia/verificar-pin", {
        state: { 
          email: response.data.correo,
          empleado: response.data.empleado,
          tipoMarcaje: response.data.tipo_marcaje,
          fromSolicitud: true
        }
      });
    } catch (error: any) {
      // Manejar errores específicos del servidor
      if (error.message) {
        setError(error.message);
      } else {
        setError("Error de conexión. Verifica tu conexión a internet.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4">
            <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
          </div>
          <CardTitle className="flex items-center justify-center gap-2">
            <Mail className="h-5 w-5" />
            Marcaje con PIN
          </CardTitle>
          <CardDescription>
            Solicita un PIN por correo para registrar tu asistencia
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Información del usuario */}
          {usuario && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <User className="h-5 w-5 text-gray-600" />
                <div>
                  <h3 className="font-medium text-gray-900">
                    {usuario.empleado?.nombres} {usuario.empleado?.apellidos}
                  </h3>
                  <p className="text-sm text-gray-600">{usuario.correo}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <CalendarDays className="h-4 w-4" />
                  <span>{fechaActual}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="h-4 w-4" />
                  <span className="font-mono">{horaActual}</span>
                </div>
              </div>
            </div>
          )}

          {/* Información sobre el proceso */}
          <Alert className="mb-6 bg-blue-50 border-blue-200">
            <Mail className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>¿Cómo funciona?</strong><br />
              El sistema determinará automáticamente si debes marcar entrada 
              o salida y te enviará un PIN de 6 dígitos a tu correo electrónico.
            </AlertDescription>
          </Alert>

          {/* Mostrar error si existe */}
          {error && (
            <Alert className="mb-6 bg-red-50 border-red-200">
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {/* Botones de acción */}
          <div className="space-y-3">
            <Button
              onClick={handleSolicitarPin}
              disabled={isLoading}
              className="w-full bg-[#EC2028] text-white hover:bg-[#000000] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando PIN...
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Solicitar PIN por Correo
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/asistencia")}
              disabled={isLoading}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al Reconocimiento Facial
            </Button>
          </div>

          {/* Instrucciones detalladas */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-3">Instrucciones:</h4>
            <ol className="text-sm text-gray-600 space-y-2">
              <li>1. Haz clic en "Solicitar PIN por Correo"</li>
              <li>2. Recibirás un correo con un PIN de 6 dígitos</li>
              <li>3. Ingresa el PIN en la siguiente pantalla</li>
              <li>4. Tu asistencia se registrará automáticamente</li>
            </ol>
            
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-xs text-yellow-800">
                <strong>Nota:</strong> El PIN expirará en 15 minutos por seguridad. 
                Si no lo usas a tiempo, deberás solicitar uno nuevo.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Footer */}
      <div className="text-muted-foreground text-center text-xs fixed bottom-4 left-0 right-0">
        SISAP 2025 - Sistema Integral de Asistencia Personal
      </div>
    </div>
  );
}