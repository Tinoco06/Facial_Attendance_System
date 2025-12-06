import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useLocation } from "react-router-dom";
import { apiService } from "@/services/api";
import { validarNombre, validarTelefono, validarID } from "@/utils/validationUtils";

// Interfaces para los datos
interface Pais {
  id: number;
  nombre: string;
  codigo_celular: string;
}

interface Departamento {
  id: number;
  nombre: string;
}

interface Cargo {
  id: number;
  nombre: string;
}

interface LugarTrabajo {
  id: number;
  nombre: string;
  direccion?: string;
}

interface ModalidadTrabajo {
  id: number;
  nombre: string;
}

// Interfaces para las respuestas de la API
interface ApiResponse<T> {
  msg: string;
  data: T[];
  total?: number;
}
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent } from "@/components/ui/shadcn/card";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/shadcn/select";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { AlertCircle } from "lucide-react";
import logo from "@/assets/logo.png";

export default function RegistroDatosPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Estados para datos de combobox
  const [paises, setPaises] = useState<Pais[]>([]);
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [cargos, setCargos] = useState<Cargo[]>([]);
  const [lugaresTrabajo, setLugaresTrabajo] = useState<LugarTrabajo[]>([]);
  const [modalidadesTrabajo, setModalidadesTrabajo] = useState<
    ModalidadTrabajo[]
  >([]);

  // Estado para datos completos (caché)
  const [datosCompletos, setDatosCompletos] = useState<any>(null);

  // Estados de carga y errores
  const [loading, setLoading] = useState(true);
  const [errorServidor, setErrorServidor] = useState("");
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({});

  // Obtener email y usuario_id desde la navegación
  const email = location.state?.email;
  const usuario_id = location.state?.usuario_id;

  // Redirigir si no hay email, usuario_id o no se estableció contraseña
  useEffect(() => {
    if (!email || !usuario_id || !location.state?.passwordSet) {
      navigate("/registro");
    }
  }, [email, usuario_id, location.state?.passwordSet, navigate]);

  // Cargar datos iniciales usando el endpoint unificado
  useEffect(() => {
    const cargarDatosIniciales = async () => {
      try {
        setLoading(true);

        // Usar el endpoint unificado
        const response = await apiService.obtenerDatosRegistro();
        const datos = response.data;

        // Guardar datos completos para filtrado local
        setDatosCompletos(datos);

        // Establecer los datos en el estado
        setPaises(datos.paises || []);
        setDepartamentos(datos.departamentos || []);
        setModalidadesTrabajo(datos.modalidades || []);

        // Cargos y lugares se filtran localmente cuando el usuario selecciona
        setCargos([]);
        setLugaresTrabajo([]);
      } catch (error) {
        console.error("Error al cargar datos iniciales:", error);
        setErrorServidor("Error al cargar los datos. Por favor recarga la página.");
        // En caso de error, mantener arrays vacíos
        setPaises([]);
        setDepartamentos([]);
        setModalidadesTrabajo([]);
        setCargos([]);
        setLugaresTrabajo([]);
      } finally {
        setLoading(false);
      }
    };

    cargarDatosIniciales();
  }, []);

  // Handler para cambio de país - filtrar lugares de trabajo localmente
  const handlePaisChange = (paisId: string) => {
    form.setValue("pais", paisId);
    form.setValue("ubicacion", ""); // Limpiar ubicación anterior

    // Limpiar error del campo
    const nuevosErrores = { ...erroresCampos };
    delete nuevosErrores.pais;
    delete nuevosErrores.ubicacion;
    setErroresCampos(nuevosErrores);

    if (!paisId || !datosCompletos) {
      setLugaresTrabajo([]);
      return;
    }

    // Filtrar lugares de trabajo localmente
    const lugaresFiltrados = datosCompletos.lugares.filter(
      (lugar: any) => lugar.pais_id === parseInt(paisId)
    );
    setLugaresTrabajo(lugaresFiltrados);
  };

  // Handler para cambio de departamento - filtrar cargos localmente
  const handleDepartamentoChange = (departamentoId: string) => {
    form.setValue("departamento", departamentoId);
    form.setValue("cargo", ""); // Limpiar cargo anterior

    // Limpiar error del campo
    const nuevosErrores = { ...erroresCampos };
    delete nuevosErrores.departamento;
    delete nuevosErrores.cargo;
    setErroresCampos(nuevosErrores);

    if (!departamentoId || !datosCompletos) {
      setCargos([]);
      return;
    }

    // Filtrar cargos localmente
    const cargosFiltrados = datosCompletos.cargos.filter(
      (cargo: any) => cargo.departamento_id === parseInt(departamentoId)
    );
    setCargos(cargosFiltrados);
  };

  const form = useForm({
    defaultValues: {
      nombre: "",
      apellido: "",
      telefono: "",
      departamento: "",
      cargo: "",
      ubicacion: "",
      pais: "",
      modalidadTrabajo: "",
    },
  });

  // Función para limpiar error de un campo específico
  const limpiarError = (campo: string) => {
    const nuevosErrores = { ...erroresCampos };
    delete nuevosErrores[campo];
    setErroresCampos(nuevosErrores);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const values = form.getValues();
    const errores: Record<string, string> = {};

    // Limpiar errores anteriores
    setErroresCampos({});
    setErrorServidor("");

    // Validar nombres con utilidades
    const resultadoNombres = validarNombre(values.nombre, "nombres");
    if (!resultadoNombres.valido) {
      errores.nombre = resultadoNombres.error!;
    }

    // Validar apellidos con utilidades
    const resultadoApellidos = validarNombre(values.apellido, "apellidos");
    if (!resultadoApellidos.valido) {
      errores.apellido = resultadoApellidos.error!;
    }

    // Validar teléfono (opcional)
    if (values.telefono) {
      const resultadoTelefono = validarTelefono(values.telefono);
      if (!resultadoTelefono.valido) {
        errores.telefono = resultadoTelefono.error!;
      }
    }

    // Validar departamento
    const resultadoDepartamento = validarID(values.departamento, "un departamento");
    if (!resultadoDepartamento.valido) {
      errores.departamento = resultadoDepartamento.error!;
    }

    // Validar cargo
    const resultadoCargo = validarID(values.cargo, "un cargo");
    if (!resultadoCargo.valido) {
      errores.cargo = resultadoCargo.error!;
    }

    // Validar país
    const resultadoPais = validarID(values.pais, "un país");
    if (!resultadoPais.valido) {
      errores.pais = resultadoPais.error!;
    }

    // Validar ubicación
    const resultadoUbicacion = validarID(values.ubicacion, "una ubicación");
    if (!resultadoUbicacion.valido) {
      errores.ubicacion = resultadoUbicacion.error!;
    }

    // Validar modalidad de trabajo
    const resultadoModalidad = validarID(values.modalidadTrabajo, "una modalidad de trabajo");
    if (!resultadoModalidad.valido) {
      errores.modalidadTrabajo = resultadoModalidad.error!;
    }

    // Si hay errores, mostrarlos y detener el envío
    if (Object.keys(errores).length > 0) {
      setErroresCampos(errores);
      // Scroll al primer error
      const primerCampoConError = Object.keys(errores)[0];
      document.getElementById(primerCampoConError)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setLoading(true);
    try {
      // Crear empleado en la base de datos
      const response = await apiService.guardarEmpleado(
        usuario_id,
        values.nombre.trim(),
        values.apellido.trim(),
        values.telefono ? values.telefono.trim() : "",
        parseInt(values.cargo),
        parseInt(values.ubicacion),
        parseInt(values.modalidadTrabajo)
      );

      // Verificar que se creó correctamente el empleado
      if (!response.data?.id) {
        throw new Error("No se pudo obtener el ID del empleado creado");
      }

      // Navegar a registro facial
      navigate("/registro/facial", {
        state: {
          email,
          usuario_id,
          empleado_id: response.data.id,
          employeeCreated: true
        }
      });
    } catch (error: any) {
      console.error("Error al guardar empleado:", error);
      setErrorServidor(error.message || "Error al guardar los datos del empleado");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted p-4 md:p-6 lg:p-10">
      <div className="w-full max-w-sm md:max-w-5xl">
        <Card className="overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-6">
                <div className="flex flex-col items-center text-center mb-2">
                  <img
                    src={logo}
                    alt="SISAP Logo"
                    className="h-16 w-auto mb-4"
                  />
                  <h1 className="text-2xl font-bold">Completa tu Registro</h1>
                  <p className="text-muted-foreground text-balance">
                    Ingresa tus datos personales y laborales
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Cuenta: <span className="font-medium text-gray-900">{email}</span>
                  </p>
                </div>

                {/* Mensaje de error del servidor */}
                {errorServidor && (
                  <Alert className="bg-red-50 border-red-200">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                      {errorServidor}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Grid de campos del formulario */}
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Nombres */}
                  <div className="space-y-2">
                    <Label htmlFor="nombre">
                      Nombres <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="nombre"
                      placeholder="Juan Carlos"
                      {...form.register("nombre")}
                      onChange={(e) => {
                        form.setValue("nombre", e.target.value);
                        limpiarError("nombre");
                      }}
                      className={erroresCampos.nombre ? "border-red-500 focus:ring-red-500" : ""}
                      disabled={loading}
                    />
                    {erroresCampos.nombre && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.nombre}
                      </p>
                    )}
                  </div>

                  {/* Apellidos */}
                  <div className="space-y-2">
                    <Label htmlFor="apellido">
                      Apellidos <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="apellido"
                      placeholder="Pérez García"
                      {...form.register("apellido")}
                      onChange={(e) => {
                        form.setValue("apellido", e.target.value);
                        limpiarError("apellido");
                      }}
                      className={erroresCampos.apellido ? "border-red-500 focus:ring-red-500" : ""}
                      disabled={loading}
                    />
                    {erroresCampos.apellido && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.apellido}
                      </p>
                    )}
                  </div>

                  {/* Teléfono */}
                  <div className="space-y-2">
                    <Label htmlFor="telefono">
                      Teléfono <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="telefono"
                      placeholder="+504 9999-9999"
                      {...form.register("telefono")}
                      onChange={(e) => {
                        form.setValue("telefono", e.target.value);
                        limpiarError("telefono");
                      }}
                      className={erroresCampos.telefono ? "border-red-500 focus:ring-red-500" : ""}
                      disabled={loading}
                    />
                    {erroresCampos.telefono && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.telefono}
                      </p>
                    )}
                  </div>

                  {/* Departamento */}
                  <div className="space-y-2">
                    <Label htmlFor="departamento">
                      Departamento <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.watch("departamento")}
                      onValueChange={handleDepartamentoChange}
                      disabled={loading}
                    >
                      <SelectTrigger
                        id="departamento"
                        className={erroresCampos.departamento ? "border-red-500" : ""}
                      >
                        <SelectValue placeholder="Selecciona un departamento" />
                      </SelectTrigger>
                      <SelectContent>
                        {departamentos.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id.toString()}>
                            {dept.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresCampos.departamento && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.departamento}
                      </p>
                    )}
                  </div>

                  {/* Cargo */}
                  <div className="space-y-2">
                    <Label htmlFor="cargo">
                      Cargo <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.watch("cargo")}
                      onValueChange={(value) => {
                        form.setValue("cargo", value);
                        limpiarError("cargo");
                      }}
                      disabled={loading || cargos.length === 0}
                    >
                      <SelectTrigger
                        id="cargo"
                        className={erroresCampos.cargo ? "border-red-500" : ""}
                      >
                        <SelectValue placeholder={
                          cargos.length === 0
                            ? "Selecciona un departamento primero"
                            : "Selecciona un cargo"
                        } />
                      </SelectTrigger>
                      <SelectContent>
                        {cargos.map((cargo) => (
                          <SelectItem key={cargo.id} value={cargo.id.toString()}>
                            {cargo.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresCampos.cargo && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.cargo}
                      </p>
                    )}
                  </div>

                  {/* País */}
                  <div className="space-y-2">
                    <Label htmlFor="pais">
                      País <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.watch("pais")}
                      onValueChange={handlePaisChange}
                      disabled={loading}
                    >
                      <SelectTrigger
                        id="pais"
                        className={erroresCampos.pais ? "border-red-500" : ""}
                      >
                        <SelectValue placeholder="Selecciona un país" />
                      </SelectTrigger>
                      <SelectContent>
                        {paises.map((pais) => (
                          <SelectItem key={pais.id} value={pais.id.toString()}>
                            {pais.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresCampos.pais && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.pais}
                      </p>
                    )}
                  </div>

                  {/* Ubicación */}
                  <div className="space-y-2">
                    <Label htmlFor="ubicacion">
                      Lugar de Trabajo <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.watch("ubicacion")}
                      onValueChange={(value) => {
                        form.setValue("ubicacion", value);
                        limpiarError("ubicacion");
                      }}
                      disabled={loading || lugaresTrabajo.length === 0}
                    >
                      <SelectTrigger
                        id="ubicacion"
                        className={erroresCampos.ubicacion ? "border-red-500" : ""}
                      >
                        <SelectValue placeholder={
                          lugaresTrabajo.length === 0
                            ? "Selecciona un país primero"
                            : "Selecciona un lugar de trabajo"
                        } />
                      </SelectTrigger>
                      <SelectContent>
                        {lugaresTrabajo.map((lugar) => (
                          <SelectItem key={lugar.id} value={lugar.id.toString()}>
                            {lugar.nombre}
                            {lugar.direccion && (
                              <span className="text-xs text-gray-500 ml-2">
                                ({lugar.direccion})
                              </span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresCampos.ubicacion && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.ubicacion}
                      </p>
                    )}
                  </div>

                  {/* Modalidad de Trabajo */}
                  <div className="space-y-2">
                    <Label htmlFor="modalidadTrabajo">
                      Modalidad de Trabajo <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={form.watch("modalidadTrabajo")}
                      onValueChange={(value) => {
                        form.setValue("modalidadTrabajo", value);
                        limpiarError("modalidadTrabajo");
                      }}
                      disabled={loading}
                    >
                      <SelectTrigger
                        id="modalidadTrabajo"
                        className={erroresCampos.modalidadTrabajo ? "border-red-500" : ""}
                      >
                        <SelectValue placeholder="Selecciona una modalidad" />
                      </SelectTrigger>
                      <SelectContent>
                        {modalidadesTrabajo.map((modalidad) => (
                          <SelectItem key={modalidad.id} value={modalidad.id.toString()}>
                            {modalidad.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {erroresCampos.modalidadTrabajo && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        {erroresCampos.modalidadTrabajo}
                      </p>
                    )}
                  </div>
                </div>

                {/* Botón de envío */}
                <div className="flex flex-col gap-2 mt-4">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#EC2028] hover:bg-[#000000]"
                  >
                    {loading ? "Guardando..." : "Continuar al Registro Facial"}
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    <span className="text-red-500">*</span> Campos obligatorios
                  </p>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
