import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent } from "@/components/ui/shadcn/card";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { apiService } from "@/services/api";
import { storageService } from "@/services/storageService";
import logo from "@/assets/logo.png";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Revisar si hay mensaje de éxito desde la recuperación
  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      // Limpiar el state para evitar que se muestre en refreshes posteriores
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, navigate, location.pathname]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    const formData = new FormData(e.target as HTMLFormElement);
    const correo = formData.get('email') as string;
    const password = formData.get('password') as string;
    
    try {
      const response = await apiService.login(correo, password);

      // Login exitoso - guardar token y datos de usuario usando storageService
      storageService.setToken(response.data.token);
      storageService.setUser(response.data.usuario);

      // Redirigir segun el rol del usuario
      if (response.data.usuario.rol === 'Administrador') {
        navigate("/admin");
      } else {
        navigate("/menu");
      }
    } catch (error: any) {
      setError(error.message || 'Error de conexión. Verifica tu conexión a internet.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form className="p-6 md:p-8" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center text-center">
                <h1 className="text-2xl font-bold">Bienvenido</h1>
                <p className="text-muted-foreground text-balance">
                  Ingresa tus credenciales para continuar
                </p>
              </div>
              {/* Mensaje de éxito */}
              {successMessage && (
                <Alert className="bg-green-50 border-green-200">
                  <AlertDescription className="text-green-800">
                    {successMessage}
                  </AlertDescription>
                </Alert>
              )}
              
              {/* Mensaje de error */}
              {error && (
                <Alert className="bg-red-50 border-red-200">
                  <AlertDescription className="text-red-800">
                    {error}
                  </AlertDescription>
                </Alert>
              )}
              
              <div className="grid gap-3">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="usuario@empresa.com"
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="grid gap-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Contraseña</Label>
                  <button
                    type="button"
                    onClick={() => navigate("/recuperar-password")}
                    className="text-sm underline-offset-2 hover:underline text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <Input 
                  id="password" 
                  name="password" 
                  type="password" 
                  placeholder="Ingresa tu contraseña"
                  required 
                  disabled={isLoading}
                />
              </div>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#EC2028] text-white hover:bg-[#000000] disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Iniciando sesión...
                  </>
                ) : (
                  'Login'
                )}
              </Button>
              <div className="text-center text-sm">
                ¿No tienes una cuenta?{" "}
                <a
                  href="#"
                  className="underline underline-offset-4"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("/registro");
                  }}
                >
                  Registrate
                </a>
              </div>
            </div>
          </form>
          <div className="bg-muted relative hidden md:block">
            <img
              src={logo}
              alt="Image"
              className="absolute inset-0 mx-auto my-auto object-contain max-w-[250px] max-h-[250px] left-0 right-0 top-0 bottom-0"
            />
          </div>
        </CardContent>
      </Card>
      <div className="text-muted-foreground text-center text-xs text-balance">
        SISAP 2025
      </div>
    </div>
  );
}
