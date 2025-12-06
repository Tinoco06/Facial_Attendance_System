import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/shadcn/card";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { ArrowLeft, Shield, Loader2, RefreshCw, CheckCircle, Clock } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/shadcn/input-otp";
import { apiService } from "@/services/api";
import logo from "@/assets/logo.png";

export default function VerificarPinAsistenciaPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [canResend, setCanResend] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [success, setSuccess] = useState(false);
  const [asistenciaData, setAsistenciaData] = useState<any>(null);

  // Obtener datos del paso anterior
  const email = location.state?.email;
  const empleado = location.state?.empleado;
  const tipoMarcaje = location.state?.tipoMarcaje;
  const fromSolicitud = location.state?.fromSolicitud;

  // Proteger la ruta - redirigir si no hay datos válidos
  useEffect(() => {
    if (!email || !fromSolicitud) {
      navigate("/asistencia/solicitar-pin");
    }
  }, [email, fromSolicitud, navigate]);

  // Countdown para reenvío
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [timeLeft]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 6) return;

    setIsLoading(true);
    setError("");

    try {
      const response = await apiService.confirmarAsistenciaConPin(pin);
      
      // PIN verificado y asistencia marcada exitosamente
      setAsistenciaData(response.data);
      setSuccess(true);
      
      // Redirigir al menú después de mostrar el éxito por unos segundos
      setTimeout(() => {
        navigate("/menu");
      }, 3000);

    } catch (error: any) {
      // Manejar errores del servidor
      if (error.message) {
        setError(error.message);
      } else {
        setError("Error de verificación. Intenta nuevamente.");
      }
      setPin(""); // Limpiar PIN en caso de error
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendPin = async () => {
    setIsLoading(true);
    setError("");

    try {
      await apiService.solicitarPinAsistencia();
      setCanResend(false);
      setTimeLeft(60);
      setError(""); // Limpiar errores previos
    } catch (error: any) {
      if (error.message) {
        setError(error.message);
      } else {
        setError("Error al reenviar PIN. Intenta nuevamente.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getTipoMarcajeColor = (tipo: string) => {
    return tipo === "entrada" ? "text-green-600" : "text-blue-600";
  };

  // Mostrar página de éxito
  if (success && asistenciaData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-muted p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mb-4">
              <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
            </div>
            <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-green-600">
              {asistenciaData.tipo === "entrada" ? "¡Entrada Registrada!" : "¡Salida Registrada!"}
            </CardTitle>
            <CardDescription>
              Tu asistencia ha sido marcada exitosamente
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Alert className="bg-green-50 border-green-200 text-left">
                <AlertDescription className="text-green-800">
                  <div className="space-y-2">
                    <div><strong>Empleado:</strong> {asistenciaData.empleado}</div>
                    <div><strong>Fecha:</strong> {asistenciaData.fecha}</div>
                    <div>
                      <strong>
                        {asistenciaData.tipo === "entrada" ? "Hora de entrada:" : "Hora de salida:"}
                      </strong>{" "}
                      {asistenciaData.tipo === "entrada" 
                        ? asistenciaData.hora_entrada 
                        : asistenciaData.hora_salida}
                    </div>
                    {asistenciaData.hora_entrada && asistenciaData.hora_salida && (
                      <div><strong>Hora de entrada:</strong> {asistenciaData.hora_entrada}</div>
                    )}
                    <div><strong>Método:</strong> PIN por correo</div>
                  </div>
                </AlertDescription>
              </Alert>

              <div className="text-sm text-gray-600">
                Serás redirigido al menú principal en unos segundos...
              </div>

              <Button
                onClick={() => navigate("/menu")}
                className="w-full bg-[#EC2028] hover:bg-[#000000]"
              >
                Ir al Menú Ahora
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4">
            <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
          </div>
          <CardTitle>Verificar PIN de Asistencia</CardTitle>
          <CardDescription>
            Ingresa el PIN de 6 dígitos que recibiste por correo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Información del marcaje */}
            <Alert className="bg-blue-50 border-blue-200">
              <Shield className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                <div className="space-y-1">
                  <div><strong>Empleado:</strong> {empleado}</div>
                  <div><strong>Correo:</strong> {email}</div>
                  <div>
                    <strong>Tipo de marcaje:</strong>{" "}
                    <span className={getTipoMarcajeColor(tipoMarcaje || "entrada")}>
                      {tipoMarcaje?.toUpperCase() || "ENTRADA"}
                    </span>
                  </div>
                </div>
              </AlertDescription>
            </Alert>

            {/* Mostrar error si existe */}
            {error && (
              <Alert className="bg-red-50 border-red-200">
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {/* Campo de PIN con InputOTP */}
            <div className="space-y-2">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={pin}
                  onChange={(value) => setPin(value)}
                  disabled={isLoading}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <p className="text-center text-sm text-gray-600">
                Ingresa los 6 dígitos que recibiste por correo
              </p>
            </div>

            {/* Botones de acción */}
            <div className="space-y-3">
              <Button
                type="submit"
                disabled={isLoading || pin.length !== 6}
                className="w-full bg-[#EC2028] text-white hover:bg-[#000000] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Marcando asistencia...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Marcar Asistencia
                  </>
                )}
              </Button>

              {/* Botón de reenvío */}
              <Button
                type="button"
                variant="outline"
                onClick={handleResendPin}
                disabled={!canResend || isLoading}
                className="w-full"
              >
                {canResend ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Reenviar PIN
                  </>
                ) : (
                  <>
                    <Clock className="mr-2 h-4 w-4" />
                    Reenviar PIN en {formatTime(timeLeft)}
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate("/asistencia/solicitar-pin")}
                disabled={isLoading}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
              </Button>
            </div>
          </form>

          {/* Instrucciones adicionales */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">¿No recibiste el PIN?</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Revisa tu carpeta de spam o correo no deseado</li>
              <li>• Verifica que tu correo esté bien escrito</li>
              <li>• El PIN expira en 15 minutos por seguridad</li>
              <li>• Puedes solicitar un nuevo PIN si es necesario</li>
            </ul>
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