import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/shadcn/card";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { Eye, EyeOff, Lock, Loader2, Check, ArrowLeft } from "lucide-react";
import { PasswordStrengthMeter, calculatePasswordStrength } from "@/components/common/PasswordStrengthMeter";
import { apiService } from "@/services/api";
import { storageService } from "@/services/storageService";
import logo from "@/assets/logo.png";

export default function RecuperarNuevaPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Obtener datos del paso anterior
  const email = location.state?.email;
  const fromVerification = location.state?.fromVerification;
  const recuperacionToken = location.state?.recuperacionToken;

  // Proteger la ruta - redirigir si no hay email, token o no viene de verificación
  useEffect(() => {
    if (!email || !fromVerification || !recuperacionToken) {
      navigate("/recuperar-password");
    }
  }, [email, fromVerification, recuperacionToken, navigate]);

  const passwordStrength = calculatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validaciones del cliente
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    // Validar longitud mínima (como en el backend)
    if (password.length < 12) {
      setError("La contraseña debe tener al menos 12 caracteres");
      return;
    }

    // Validar requisitos del backend: mayúscula, minúscula, número
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      setError("La contraseña debe contener al menos: 1 minúscula, 1 mayúscula y 1 número");
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiService.actualizarPassword(password, recuperacionToken);
      
      // Éxito - mostrar mensaje y redirigir después de un delay
      setSuccess(true);
      
      // Limpiar cualquier dato de sesion existente antes de redirigir usando storageService
      storageService.clearAuth();
      
      // Redirigir al login después de 3 segundos
      setTimeout(() => {
        navigate("/", {
          state: {
            message: "Contraseña actualizada exitosamente. Inicia sesión con tu nueva contraseña."
          }
        });
      }, 3000);
      
    } catch (error: any) {
      // Manejar errores del servidor
      if (error.message) {
        setError(error.message);
      } else {
        setError("Error al actualizar la contraseña. Intenta nuevamente.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Mostrar página de éxito
  if (success) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-muted p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mb-4">
              <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
            </div>
            <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle className="text-green-600">¡Contraseña Actualizada!</CardTitle>
            <CardDescription>
              Tu contraseña ha sido cambiada exitosamente
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert className="bg-green-50 border-green-200">
              <AlertDescription className="text-green-800">
                Serás redirigido al inicio de sesión en unos segundos para que 
                puedas ingresar con tu nueva contraseña.
              </AlertDescription>
            </Alert>
            <div className="mt-4">
              <Button
                onClick={() => navigate("/")}
                className="w-full bg-[#EC2028] hover:bg-[#000000]"
              >
                Ir al Login Ahora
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
          <CardTitle>Nueva Contraseña</CardTitle>
          <CardDescription>
            Crea una contraseña segura para tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Información del correo */}
            <Alert className="bg-blue-50 border-blue-200">
              <Lock className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                <strong>Cuenta:</strong> {email}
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

            {/* Campo de nueva contraseña */}
            <div className="space-y-2">
              <Label htmlFor="password">Nueva Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>


              {/* Indicador de fortaleza usando componente reutilizable */}
              <PasswordStrengthMeter password={password} showRequirements />
            </div>

            {/* Campo de confirmar contraseña */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Contraseña</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              
              {/* Indicador de coincidencia */}
              {confirmPassword && (
                <div className="flex items-center text-sm">
                  {password === confirmPassword ? (
                    <span className="text-green-600">Las contraseñas coinciden</span>
                  ) : (
                    <span className="text-red-600">Las contraseñas no coinciden</span>
                  )}
                </div>
              )}
            </div>


            {/* Botones de acción */}
            <div className="space-y-3">
              <Button
                type="submit"
                disabled={
                  isLoading || 
                  !password || 
                  !confirmPassword || 
                  password !== confirmPassword || 
                  password.length < 12 ||
                  !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)
                }
                className="w-full bg-[#EC2028] text-white hover:bg-[#000000] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Actualizando contraseña...
                  </>
                ) : (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Actualizar Contraseña
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate("/recuperar/verificar-pin", {
                  state: { email: email, fromRecovery: true }
                })}
                disabled={isLoading}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      
      {/* Footer */}
      <div className="text-muted-foreground text-center text-xs fixed bottom-4 left-0 right-0">
        SISAP 2025
      </div>
    </div>
  );
}