import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { apiService } from "@/services/api";
import { validarEmail } from "@/utils/validationUtils";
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
import { Mail, ArrowRight, Info } from "lucide-react";
import logo from "@/assets/logo.png";

export default function RegistroEmailPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const form = useForm({
    defaultValues: {
      email: "",
      confirmEmail: "",
    },
  });

  const handleSubmit = async (data: any) => {
    // Validar email con utilidades
    const resultadoEmail = validarEmail(data.email);
    if (!resultadoEmail.valido) {
      form.setError("email", {
        type: "manual",
        message: resultadoEmail.error,
      });
      return;
    }

    // Validar confirmación de email con utilidades
    const resultadoConfirmEmail = validarEmail(data.confirmEmail);
    if (!resultadoConfirmEmail.valido) {
      form.setError("confirmEmail", {
        type: "manual",
        message: resultadoConfirmEmail.error,
      });
      return;
    }

    // Validar que los emails coincidan
    if (data.email.trim().toLowerCase() !== data.confirmEmail.trim().toLowerCase()) {
      form.setError("confirmEmail", {
        type: "manual",
        message: "Los correos electrónicos no coinciden",
      });
      return;
    }

    setIsLoading(true);
    try {
      await apiService.validarCorreo(data.email.trim().toLowerCase());
      setEmailSent(true);
      // Después de 2 segundos, redirigir a la página de código
      setTimeout(() => {
        navigate("/registro/codigo", { state: { email: data.email.trim().toLowerCase() } });
      }, 2000);
    } catch (error: any) {
      form.setError("email", {
        type: "manual",
        message: error.message || "Error al enviar el código",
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
          <CardTitle>Crear Cuenta</CardTitle>
          <CardDescription>
            Ingresa tu correo electrónico para comenzar el registro
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!emailSent ? (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(handleSubmit)}
                className="space-y-4"
              >
                <FormField
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Correo Electrónico *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                          <Input
                            {...field}
                            type="email"
                            placeholder="correo@ejemplo.com"
                            className="pl-10"
                            required
                            maxLength={255}
                            onBlur={(e) => {
                              const resultado = validarEmail(e.target.value);
                              if (!resultado.valido) {
                                form.setError("email", {
                                  type: "manual",
                                  message: resultado.error,
                                });
                              } else {
                                form.clearErrors("email");
                              }
                            }}
                          />
                        </div>
                      </FormControl>
                      <FormDescription className="text-xs">
                        Usa tu correo corporativo (5-255 caracteres)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="confirmEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirmar Correo Electrónico *</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                          <Input
                            {...field}
                            type="email"
                            placeholder="correo@ejemplo.com"
                            className="pl-10"
                            required
                            maxLength={255}
                            onBlur={(e) => {
                              const email = form.getValues("email");
                              if (e.target.value.trim().toLowerCase() !== email.trim().toLowerCase()) {
                                form.setError("confirmEmail", {
                                  type: "manual",
                                  message: "Los correos electrónicos no coinciden",
                                });
                              } else {
                                form.clearErrors("confirmEmail");
                              }
                            }}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Información adicional */}
                <Alert className="bg-blue-50 border-blue-200">
                  <Info className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800 text-sm">
                    Te enviaremos un código de verificación para confirmar tu
                    identidad antes de continuar con el registro.
                  </AlertDescription>
                </Alert>

                {/* Botones de acción */}
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate("/")}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 bg-[#EC2028] hover:bg-[#000000]"
                  >
                    {isLoading ? (
                      "Enviando..."
                    ) : (
                      <>
                        Continuar
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            // Mensaje de confirmación
            <div className="text-center space-y-4 py-4">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <Mail className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  ¡Correo enviado!
                </h3>
                <p className="text-sm text-gray-600 mt-2">
                  Hemos enviado un código de verificación a tu correo.
                  Redirigiendo...
                </p>
              </div>
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#EC2028]"></div>
              </div>
            </div>
          )}

          {/* Link para volver al login */}
          {!emailSent && (
            <div className="text-center mt-6">
              <p className="text-sm text-gray-600">
                ¿Ya tienes una cuenta?{" "}
                <Button
                  variant="link"
                  onClick={() => navigate("/")}
                  className="text-[#EC2028] hover:text-[#000000] p-0"
                >
                  Inicia sesión
                </Button>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-muted-foreground text-center text-xs mt-4">
        SISAP 2025
      </div>
    </div>
  );
}
