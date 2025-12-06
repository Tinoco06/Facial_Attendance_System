import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { apiService } from "@/services/api";
import { Button } from "@/components/ui/shadcn/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/shadcn/card";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/shadcn/input-otp";
import { Mail, ArrowRight, RefreshCw, AlertCircle, CheckCircle } from "lucide-react";
import logo from "@/assets/logo.png";

export default function RegistroCodigoPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [codigo, setCodigo] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutos en segundos
  const [canResend, setCanResend] = useState(false);

  // Obtener email desde la navegación
  const email = location.state?.email;

  // Redirigir si no hay email
  useEffect(() => {
    if (!email) {
      navigate("/registro");
    }
  }, [email, navigate]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
      setCodigo(""); // Limpiar código cuando expire
      setError("El código ha expirado. Solicita un nuevo código para continuar.");
    }
  }, [timeLeft]);

  // Formatear tiempo en MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Manejar cambio de código
  const handleCodigoChange = (value: string) => {
    setCodigo(value);
    setError(""); // Limpiar error al escribir
    
    // Auto-verificar cuando se completen los 6 dígitos (solo si no ha expirado)
    if (value.length === 6 && timeLeft > 0) {
      handleVerificar(value);
    }
  };

  // Verificar código
  const handleVerificar = async (codigoAVerificar: string = codigo) => {
    if (codigoAVerificar.length !== 6) {
      setError("El código debe tener 6 dígitos");
      return;
    }

    if (timeLeft === 0) {
      setError("El código ha expirado. Solicita un nuevo código.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await apiService.verificarPin(email, codigoAVerificar);

      if (response.data.verificado) {
        // Guardar token de registro temporalmente
        if (response.data.registrationToken) {
          localStorage.setItem('registrationToken', response.data.registrationToken);
        }

        // Código correcto - navegar a contraseña
        navigate("/registro/password", { state: { email } });
      } else {
        setError("Código incorrecto. Verifica e intenta nuevamente.");
        setCodigo(""); // Limpiar campo
      }
    } catch (error: any) {
      setError(error.message || "Error al verificar el código");
      setCodigo(""); // Limpiar campo
    } finally {
      setIsLoading(false);
    }
  };

  // Reenviar código
  const handleReenviar = async () => {
    setIsResending(true);
    setError("");
    
    try {
      await apiService.validarCorreo(email);
      setTimeLeft(300); // Reiniciar timer
      setCanResend(false);
      setCodigo(""); // Limpiar campo
    } catch (error: any) {
      setError(error.message || "Error al reenviar el código");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4">
            <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
          </div>
          <CardTitle>Verifica tu Email</CardTitle>
          <CardDescription>
            Ingresa el código de 6 dígitos que enviamos a:<br />
            <span className="font-medium text-gray-900">{email}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Código OTP */}
          <div className="space-y-4">
            <div className="flex justify-center">
              <InputOTP
                maxLength={6}
                value={codigo}
                onChange={handleCodigoChange}
                disabled={isLoading || timeLeft === 0}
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

            {/* Error */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Timer */}
            <div className="text-center">
              <p className="text-sm text-gray-600">
                {!canResend ? (
                  <>
                    Código válido por: <span className="font-mono font-semibold text-[#EC2028]">
                      {formatTime(timeLeft)}
                    </span>
                  </>
                ) : (
                  <span className="text-orange-600">
                    El código ha expirado
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Información adicional */}
          <Alert className="bg-blue-50 border-blue-200">
            <Mail className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800 text-sm">
              <strong>¿No recibiste el código?</strong>
              <br />
              Revisa tu bandeja de spam o solicita un nuevo código.
            </AlertDescription>
          </Alert>

          {/* Botones de acción */}
          <div className="space-y-3">
            {/* Botón verificar manual (solo si no se auto-verifica) */}
            {codigo.length === 6 && !isLoading && timeLeft > 0 && (
              <Button
                onClick={() => handleVerificar()}
                disabled={isLoading || timeLeft === 0}
                className="w-full bg-[#EC2028] hover:bg-[#000000]"
              >
                {isLoading ? (
                  "Verificando..."
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Verificar Código
                  </>
                )}
              </Button>
            )}

            {/* Botón reenviar */}
            <Button
              variant="outline"
              onClick={handleReenviar}
              disabled={!canResend || isResending}
              className="w-full"
            >
              {isResending ? (
                "Reenviando..."
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  {canResend ? "Reenviar Código" : `Reenviar en ${formatTime(timeLeft)}`}
                </>
              )}
            </Button>

            {/* Botón atrás */}
            <Button
              variant="ghost"
              onClick={() => navigate("/registro")}
              className="w-full"
            >
              Cambiar correo electrónico
            </Button>
          </div>

        </CardContent>
      </Card>

      <div className="text-muted-foreground text-center text-xs mt-4">
        SISAP 2025
      </div>
    </div>
  );
}