import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/shadcn/avatar";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Building,
  Calendar,
  Save,
  Loader2,
  CheckCircle,
  AlertTriangle,
  AlertCircle
} from "lucide-react";
import { apiService } from "@/services/api";
import { BackButton } from "@/components/common/BackButton";
import { validarEmail, validarTelefono } from "@/utils/validationUtils";
import logo from "@/assets/logo.png";

interface UserProfile {
  nombres: string;
  apellidos: string;
  telefono: string;
  email: string;
  departamento: string;
  cargo: string;
  ubicacion: string;
  modalidad: string;
  fechaIngreso: string;
  iniciales: string;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});

  const [originalData, setOriginalData] = useState<UserProfile>({
    nombres: "",
    apellidos: "",
    telefono: "",
    email: "",
    departamento: "",
    cargo: "",
    ubicacion: "",
    modalidad: "",
    fechaIngreso: "",
    iniciales: ""
  });

  const [formData, setFormData] = useState<UserProfile>({
    nombres: "",
    apellidos: "",
    telefono: "",
    email: "",
    departamento: "",
    cargo: "",
    ubicacion: "",
    modalidad: "",
    fechaIngreso: "",
    iniciales: ""
  });

  // Cargar datos del perfil
  useEffect(() => {
    const cargarPerfil = async () => {
      try {
        setLoading(true);
        const result = await apiService.obtenerMiPerfil();
        const profileData = {
          nombres: result.data.nombres,
          apellidos: result.data.apellidos,
          telefono: result.data.telefono,
          email: result.data.email,
          departamento: result.data.departamento,
          cargo: result.data.cargo,
          ubicacion: result.data.ubicacion,
          modalidad: result.data.modalidad,
          fechaIngreso: result.data.fechaIngreso,
          iniciales: result.data.iniciales
        };
        
        setOriginalData(profileData);
        setFormData(profileData);
      } catch (error: any) {
        setMessage({ type: 'error', text: error.message || 'Error al cargar los datos del perfil' });
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    cargarPerfil();
  }, [navigate]);

  const handleInputChange = (field: keyof UserProfile, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpiar error del campo cuando el usuario empieza a escribir
    if (erroresCampos[field]) {
      const nuevosErrores = { ...erroresCampos };
      delete nuevosErrores[field];
      setErroresCampos(nuevosErrores);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage(null);
      const errores: Record<string, string> = {};

      // Validar email
      const resultadoEmail = validarEmail(formData.email);
      if (!resultadoEmail.valido) {
        errores.email = resultadoEmail.error!;
      }

      // Validar teléfono (solo si no está vacío, ya que es opcional)
      if (formData.telefono && formData.telefono.trim().length > 0) {
        const resultadoTelefono = validarTelefono(formData.telefono);
        if (!resultadoTelefono.valido) {
          errores.telefono = resultadoTelefono.error!;
        }
      }

      // Si hay errores de validación, mostrarlos y no enviar
      if (Object.keys(errores).length > 0) {
        setErroresCampos(errores);
        setSaving(false);
        return;
      }

      await apiService.actualizarMiPerfil({
        telefono: formData.telefono,
        email: formData.email
      });

      setMessage({ type: 'success', text: 'Perfil actualizado correctamente' });
      setOriginalData(formData);
      setErroresCampos({}); // Limpiar errores

      // Actualizar localStorage si es necesario
      const usuarioData = localStorage.getItem('usuario');
      if (usuarioData) {
        const usuario = JSON.parse(usuarioData);
        if (usuario.empleado) {
          usuario.empleado.nombres = formData.nombres;
          usuario.empleado.apellidos = formData.apellidos;
          localStorage.setItem('usuario', JSON.stringify(usuario));
        }
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Error de conexión. Intenta nuevamente.' });
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = formData.telefono !== originalData.telefono || formData.email !== originalData.email;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-6">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-[#EC2028]" />
            <p className="text-gray-600">Cargando perfil...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      {/* Header */}
      <div className="max-w-4xl mx-auto mb-6">
        <div className="flex items-center justify-between">
          <BackButton to="/menu" label="Volver al menú" variant="ghost" />
          <img src={logo} alt="Logo SISAP" className="h-10 w-auto" />
        </div>
      </div>

      {/* Contenido principal */}
      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-3 gap-6">
          {/* Panel izquierdo - Avatar e info básica */}
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Mi Perfil</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <Avatar className="h-24 w-24 mx-auto border-4 border-white shadow-lg">
                <AvatarImage src="" />
                <AvatarFallback className="bg-[#EC2028] text-white text-2xl">
                  {formData.iniciales}
                </AvatarFallback>
              </Avatar>
              
              <div>
                <h2 className="text-xl font-bold">
                  {formData.nombres} {formData.apellidos}
                </h2>
                <p className="text-gray-600">{formData.cargo}</p>
                <p className="text-gray-500 text-sm">{formData.departamento}</p>
              </div>

              <div className="text-sm text-gray-600 space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Desde {formData.fechaIngreso}</span>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  <span>{formData.modalidad}</span>
                </div>
                <div className="flex items-center justify-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>{formData.ubicacion}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Panel derecho - Formulario de edición */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Información Personal</CardTitle>
              <p className="text-sm text-gray-600">
                Edita tu información personal. Los campos marcados con * son obligatorios.
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Mensaje de estado */}
              {message && (
                <Alert className={message.type === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
                  {message.type === 'success' ? 
                    <CheckCircle className="h-4 w-4 text-green-600" /> : 
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                  }
                  <AlertDescription className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                    {message.text}
                  </AlertDescription>
                </Alert>
              )}

              {/* Nota informativa */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium">Información importante:</p>
                    <p>Solo puedes editar tu teléfono y correo electrónico. Los nombres requieren autorización administrativa.</p>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {/* Nombres */}
                <div className="space-y-2">
                  <Label htmlFor="nombres" className="text-gray-600">Nombres (solo lectura)</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="nombres"
                      value={formData.nombres}
                      className="pl-10 bg-gray-50 cursor-not-allowed"
                      placeholder="Tus nombres"
                      readOnly
                    />
                  </div>
                </div>

                {/* Apellidos */}
                <div className="space-y-2">
                  <Label htmlFor="apellidos" className="text-gray-600">Apellidos (solo lectura)</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="apellidos"
                      value={formData.apellidos}
                      className="pl-10 bg-gray-50 cursor-not-allowed"
                      placeholder="Tus apellidos"
                      readOnly
                    />
                  </div>
                </div>

                {/* Teléfono */}
                <div className="space-y-2">
                  <Label htmlFor="telefono">Teléfono</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="telefono"
                      value={formData.telefono}
                      onChange={(e) => handleInputChange('telefono', e.target.value)}
                      className={`pl-10 ${erroresCampos.telefono ? 'border-red-500 focus:ring-red-500' : ''}`}
                      placeholder="Tu número de teléfono"
                    />
                  </div>
                  {erroresCampos.telefono && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {erroresCampos.telefono}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className={`pl-10 ${erroresCampos.email ? 'border-red-500 focus:ring-red-500' : ''}`}
                      placeholder="tu.email@ejemplo.com"
                      required
                    />
                  </div>
                  {erroresCampos.email && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {erroresCampos.email}
                    </p>
                  )}
                </div>

                {/* Departamento (solo lectura) */}
                <div className="space-y-2">
                  <Label htmlFor="departamento">Departamento</Label>
                  <div className="relative">
                    <Building className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="departamento"
                      value={formData.departamento}
                      className="pl-10 bg-gray-50"
                      disabled
                      title="El departamento es asignado por el administrador"
                    />
                  </div>
                </div>

                {/* Cargo (solo lectura) */}
                <div className="space-y-2">
                  <Label htmlFor="cargo">Cargo</Label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="cargo"
                      value={formData.cargo}
                      className="pl-10 bg-gray-50"
                      disabled
                      title="El cargo es asignado por el administrador"
                    />
                  </div>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex gap-4 pt-4">
                <Button
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                  className="flex-1 bg-[#EC2028] hover:bg-[#000000]"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Guardar Cambios
                    </>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => setFormData(originalData)}
                  disabled={saving || !hasChanges}
                >
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center mt-8">
        <p className="text-gray-500 text-sm">SISAP 2025</p>
      </div>
    </div>
  );
}