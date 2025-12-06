import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/shadcn/card";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { ArrowLeft, Mail, Loader2, Info } from "lucide-react";
import { apiService } from "@/services/api";
import { validarEmail } from "@/utils/validationUtils";
import logo from "@/assets/logo.png";

export default function RecuperarPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    // Validar email con utilidades
    const resultadoEmail = validarEmail(email);
    if (!resultadoEmail.valido) {
      setError(resultadoEmail.error!);
      setIsLoading(false);
      return;
    }

    try {
      const response = await apiService.iniciarRecuperacion(email.trim().toLowerCase());

      // Redirigir a la página de verificación de PIN con el correo
      navigate("/recuperar/verificar-pin", {
        state: { email: email.trim().toLowerCase(), fromRecovery: true }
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
          <CardTitle>Recuperar Contraseña</CardTitle>
          <CardDescription>
            Ingresa tu correo electrónico para recibir un PIN de verificación
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Información importante */}
            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Solo puedes recuperar contraseñas de cuentas ya registradas 
                y completamente configuradas en el sistema.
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

            {/* Campo de correo electrónico */}
            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="usuario@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="w-full"
              />
            </div>

            {/* Botones de acción */}
            <div className="space-y-3">
              <Button
                type="submit"
                disabled={isLoading || !email.trim()}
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
                    Enviar PIN de Recuperación
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/")}
                disabled={isLoading}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al Login
              </Button>
            </div>
          </form>

          {/* Información adicional */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">¿Qué sucede después?</h4>
            <ol className="text-sm text-gray-600 space-y-1">
              <li>1. Recibirás un PIN de 6 dígitos en tu correo</li>
              <li>2. Ingresa el PIN en la siguiente pantalla</li>
              <li>3. Crea tu nueva contraseña</li>
              <li>4. Inicia sesión con tu nueva contraseña</li>
            </ol>
          </div>
        </CardContent>
      </Card>
      
      {/* Footer */}
      <div className="text-muted-foreground text-center text-xs fixed bottom-4 left-0 right-0">
        SISAP 2025
      </div>
    </div>
  );
}