import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { apiService } from "@/services/api";
import { validarPassword, validarPasswordsCoinciden } from "@/utils/validationUtils";
import {
  Form,
  FormField,
  FormItem,
  FormControl,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/shadcn/form";
import { Input } from "@/components/ui/shadcn/input";
import { Button } from "@/components/ui/shadcn/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/shadcn/card";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { Lock, Eye, EyeOff, Shield, CheckCircle } from "lucide-react";
import { PasswordStrengthMeter, calculatePasswordStrength } from "@/components/common/PasswordStrengthMeter";
import logo from "@/assets/logo.png";

export default function RegistroPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Obtener email desde la navegación
  const email = location.state?.email;

  // Redirigir si no hay email
  React.useEffect(() => {
    if (!email) {
      navigate("/registro");
    }
  }, [email, navigate]);

  const form = useForm({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });


  const handleSubmit = async (data: any) => {
    // Validar contraseña con utilidades
    const resultadoPassword = validarPassword(data.password);
    if (!resultadoPassword.valido) {
      form.setError("password", {
        type: "manual",
        message: resultadoPassword.error,
      });
      return;
    }

    // Validar que las contraseñas coincidan
    const resultadoCoinciden = validarPasswordsCoinciden(data.password, data.confirmPassword);
    if (!resultadoCoinciden.valido) {
      form.setError("confirmPassword", {
        type: "manual",
        message: resultadoCoinciden.error,
      });
      return;
    }

    setIsLoading(true);

    try {
      // Obtener token de registro
      const registrationToken = localStorage.getItem('registrationToken');

      if (!registrationToken) {
        throw new Error('Token de registro no encontrado. Inicia el proceso nuevamente.');
      }

      // Crear usuario en la base de datos usando token temporal
      const response = await apiService.crearUsuario(email, data.password, registrationToken);

      if (!response.data?.id) {
        throw new Error('No se recibió el ID del usuario creado');
      }

      // Navegar a datos personales pasando el usuario_id
      navigate("/registro/datos", {
        state: {
          email,
          usuario_id: response.data.id,
          passwordSet: true
        }
      });
    } catch (error: any) {
      form.setError("password", {
        type: "manual",
        message: error.message || "Error al crear el usuario",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4">
            <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
          </div>
          <CardTitle className="flex items-center justify-center gap-2">
            <Lock className="h-5 w-5" />
            Crear Contraseña
          </CardTitle>
          <CardDescription>
            Establece una contraseña segura para tu cuenta:<br />
            <span className="font-medium text-gray-900">{email}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="space-y-4"
            >
              <FormField
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nueva Contraseña *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                          {...field}
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••••••"
                          className="pl-10 pr-10"
                          required
                          maxLength={250}
                          onBlur={(e) => {
                            const resultado = validarPassword(e.target.value);
                            if (!resultado.valido && e.target.value.length > 0) {
                              form.setError("password", {
                                type: "manual",
                                message: resultado.error,
                              });
                            }
                          }}
                          onChange={(e) => {
                            field.onChange(e);
                            // Limpiar errores mientras escribe si la longitud es < 12
                            if (e.target.value.length < 12) {
                              form.clearErrors("password");
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 h-4 w-4 text-gray-400 hover:text-gray-600"
                        >
                          {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </FormControl>

                    {/* Indicador de fortaleza usando componente reutilizable */}
                    <PasswordStrengthMeter password={field.value || ""} />

                    <FormDescription className="text-xs">
                      Mínimo 12 caracteres, incluye mayúsculas, minúsculas, números y símbolos
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar Contraseña *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <Input
                          {...field}
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="••••••••••••"
                          className="pl-10 pr-10"
                          required
                          maxLength={250}
                          onBlur={(e) => {
                            const password = form.getValues("password");
                            if (e.target.value !== password) {
                              form.setError("confirmPassword", {
                                type: "manual",
                                message: "Las contraseñas no coinciden",
                              });
                            } else {
                              form.clearErrors("confirmPassword");
                            }
                          }}
                          onChange={(e) => {
                            field.onChange(e);
                            // Limpiar error si coinciden mientras escribe
                            const password = form.getValues("password");
                            if (e.target.value === password) {
                              form.clearErrors("confirmPassword");
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-2.5 h-4 w-4 text-gray-400 hover:text-gray-600"
                        >
                          {showConfirmPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Requerimientos de contraseña */}
              <Alert className="bg-blue-50 border-blue-200">
                <Shield className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800 text-sm">
                  <strong>Requisitos de seguridad:</strong>
                  <ul className="mt-1 space-y-1 text-xs">
                    <li className="flex items-center gap-1">
                      <CheckCircle className={`h-3 w-3 ${form.watch("password")?.length >= 12 ? "text-green-600" : "text-gray-400"}`} />
                      Mínimo 12 caracteres
                    </li>
                    <li className="flex items-center gap-1">
                      <CheckCircle className={`h-3 w-3 ${/[A-Z]/.test(form.watch("password") || "") ? "text-green-600" : "text-gray-400"}`} />
                      Al menos una mayúscula
                    </li>
                    <li className="flex items-center gap-1">
                      <CheckCircle className={`h-3 w-3 ${/[a-z]/.test(form.watch("password") || "") ? "text-green-600" : "text-gray-400"}`} />
                      Al menos una minúscula
                    </li>
                    <li className="flex items-center gap-1">
                      <CheckCircle className={`h-3 w-3 ${/\d/.test(form.watch("password") || "") ? "text-green-600" : "text-gray-400"}`} />
                      Al menos un número
                    </li>
                  </ul>
                </AlertDescription>
              </Alert>

              {/* Botones de acción */}
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/registro/codigo", { state: { email } })}
                  className="flex-1"
                >
                  Atrás
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading || calculatePasswordStrength(form.watch("password") || "") < 3}
                  className="flex-1 bg-[#EC2028] hover:bg-[#000000]"
                >
                  {isLoading ? "Guardando..." : "Continuar"}
                </Button>
              </div>
            </form>
          </Form>

          {/* Progress indicator */}
          <div className="text-center mt-6">
            <p className="text-xs text-gray-400">
              Paso 2 de 4 - Configurando tu acceso
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="text-muted-foreground text-center text-xs mt-4">
        SISAP 2025
      </div>
    </div>
  );
}