import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
import { Alert, AlertDescription } from "@/components/ui/shadcn/alert";
import { Badge } from "@/components/ui/shadcn/badge";
import {
  Camera,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  ArrowLeft,
  RefreshCw,
  User,
  Calendar,
  MapPin,
} from "lucide-react";
import { apiService } from "@/services/api";
import { storageService } from "@/services/storageService";
import { formatearHoraActual, formatearFechaLarga } from "@/utils/dateUtils";
import logo from "@/assets/logo.png";

export default function RegistroAsistenciaPage() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Estados
  const [cameraActive, setCameraActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<
    "idle" | "verifying" | "success" | "failed"
  >("idle");
  const [registroTipo, setRegistroTipo] = useState<"entrada" | "salida">(
    "entrada"
  );
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const [photoTaken, setPhotoTaken] = useState(false);

  // Datos del usuario desde storageService y backend
  const [userData, setUserData] = useState({
    nombre: "Cargando...",
    codigo: "",
    departamento: "",
    ultimoRegistro: null,
    horaActual: formatearHoraActual(),
    fecha: formatearFechaLarga(new Date()),
  });
  const [cargandoDatosUsuario, setCargandoDatosUsuario] = useState(true);

  // Estados adicionales para controlar el flujo
  const [registroCompleto, setRegistroCompleto] = useState(false);
  const [cargandoEstado, setCargandoEstado] = useState(true);

  // Función para comprimir imagen si es muy grande
  const compressImage = (imageData: string, quality: number = 0.5): string => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      // Reducir más el tamaño si es necesario
      const maxSize = 400;
      let { width, height } = img;
      
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = (height * maxSize) / width;
          width = maxSize;
        } else {
          width = (width * maxSize) / height;
          height = maxSize;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      ctx?.drawImage(img, 0, 0, width, height);
    };
    
    img.src = imageData;
    return canvas.toDataURL('image/jpeg', quality);
  };

  // Cargar datos del usuario usando storageService centralizado
  const cargarDatosUsuario = async () => {
    try {
      setCargandoDatosUsuario(true);

      // Obtener datos usando storageService
      const usuario = storageService.getUser();
      const token = storageService.getToken();

      if (!usuario || !token) {
        setCargandoDatosUsuario(false);
        navigate('/');
        return;
      }
      
      // Timeout para evitar que se quede colgado
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 10000); // 10 segundos timeout
      
      try {
        // Hacer request al backend para obtener datos completos del empleado
        const response = await fetch('http://localhost:3003/empleado/mi-perfil', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.ok) {
          const result = await response.json();
          setUserData({
            nombre: result.data.nombres + ' ' + result.data.apellidos,
            codigo: '',
            departamento: result.data.departamento || 'Sin departamento',
            ultimoRegistro: null,
            horaActual: formatearHoraActual(),
            fecha: formatearFechaLarga(new Date()),
          });
        } else {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (fetchError) {
        clearTimeout(timeoutId);

        // Fallback con datos basicos usando storageService
        setUserData({
          nombre: usuario.empleado ?
            `${usuario.empleado.nombres} ${usuario.empleado.apellidos}` :
            'Usuario sin empleado',
          codigo: '',
          departamento: usuario.empleado?.departamento || 'Sin departamento',
          ultimoRegistro: null,
          horaActual: formatearHoraActual(),
          fecha: formatearFechaLarga(new Date()),
        });
      }
    } catch (error) {
      console.error('Error general cargando datos del usuario:', error);
      // Fallback basico
      setUserData({
        nombre: 'Error cargando datos',
        codigo: '',
        departamento: 'N/A',
        ultimoRegistro: null,
        horaActual: formatearHoraActual(),
        fecha: formatearFechaLarga(new Date()),
      });
    } finally {
      setCargandoDatosUsuario(false);
    }
  };

  // Verificar estado actual del registro
  const verificarEstadoRegistro = async () => {
    try {
      setCargandoEstado(true);

      // Verificar autenticacion usando storageService
      const token = storageService.getToken();
      if (!token) {
        navigate('/');
        return;
      }
      
      // Obtener la fecha actual en formato YYYY-MM-DD usando timezone local
      const ahora = new Date();
      const año = ahora.getFullYear();
      const mes = (ahora.getMonth() + 1).toString().padStart(2, '0');
      const dia = ahora.getDate().toString().padStart(2, '0');
      const fechaHoy = `${año}-${mes}-${dia}`;
      
      // Hacer llamada al backend para verificar el registro de hoy
      const result = await apiService.verificarEstadoRegistro(fechaHoy);
      
      if (result.data.registro) {
        // Hay un registro hoy
        if (result.data.registro.hora_entrada && result.data.registro.hora_salida) {
          // Ya tiene entrada y salida - registro completo
          setRegistroCompleto(true);
        } else if (result.data.registro.hora_entrada && !result.data.registro.hora_salida) {
          // Solo tiene entrada - próximo registro es salida
          setRegistroTipo("salida");
        } else {
          // No debería ocurrir, pero por defecto entrada
          setRegistroTipo("entrada");
        }
      } else {
        // No hay registro hoy - próximo registro es entrada
        setRegistroTipo("entrada");
      }
    } catch (error) {
      console.error("Error verificando estado:", error);
      // Fallback a lógica por hora
      const horaActual = new Date().getHours();
      setRegistroTipo(horaActual > 12 ? "salida" : "entrada");
    } finally {
      setCargandoEstado(false);
    }
  };

  // Cargar datos al montar el componente
  useEffect(() => {
    cargarDatosUsuario();
    verificarEstadoRegistro();
  }, []);

  // Actualizar hora actual cada segundo usando formatearHoraActual
  useEffect(() => {
    const interval = setInterval(() => {
      setUserData(prev => ({
        ...prev,
        horaActual: formatearHoraActual()
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Iniciar cámara
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640, max: 640 },
          height: { ideal: 480, max: 480 },
          facingMode: "user",
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
        setCameraError(false);
      }
    } catch (err) {
      console.error("Error al acceder a la cámara:", err);
      setCameraError(true);
    }
  };

  // Detener cámara
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  // Capturar foto y verificar automáticamente
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        // Capturar imagen con resolución optimizada
        const maxWidth = 640;
        const maxHeight = 480;
        const videoWidth = videoRef.current.videoWidth;
        const videoHeight = videoRef.current.videoHeight;
        
        // Calcular dimensiones manteniendo aspect ratio
        let targetWidth = videoWidth;
        let targetHeight = videoHeight;
        
        if (targetWidth > maxWidth || targetHeight > maxHeight) {
          const aspectRatio = videoWidth / videoHeight;
          if (targetWidth > maxWidth) {
            targetWidth = maxWidth;
            targetHeight = maxWidth / aspectRatio;
          }
          if (targetHeight > maxHeight) {
            targetHeight = maxHeight;
            targetWidth = maxHeight * aspectRatio;
          }
        }
        
        canvasRef.current.width = targetWidth;
        canvasRef.current.height = targetHeight;
        context.drawImage(videoRef.current, 0, 0, targetWidth, targetHeight);
        
        // Generar imagen con calidad reducida para reducir tamaño
        const imageData = canvasRef.current.toDataURL("image/jpeg", 0.7);
        
        
        setCapturedImage(imageData);
        
        // Detener cámara y marcar como foto tomada
        stopCamera();
        setPhotoTaken(true);
        
        // Iniciar verificación automática
        setTimeout(() => {
          verifyAttendanceAuto(imageData);
        }, 500); // Pequeña pausa para mostrar la foto capturada
      }
    }
  };

  // Verificar asistencia automática (después de captura)
  const verifyAttendanceAuto = async (imageData: string) => {
    setVerificationStatus("verifying");
    setIsProcessing(true);

    // Comprimir imagen si es muy grande (más de 500KB)
    let finalImageData = imageData;
    const imageSizeKB = Math.round(imageData.length / 1024);
    
    if (imageSizeKB > 500) {
      // Aplicar compresión más agresiva
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      await new Promise((resolve) => {
        img.onload = () => {
          const maxSize = 320; // Reducir aún más
          let { width, height } = img;
          
          if (width > maxSize || height > maxSize) {
            const aspectRatio = width / height;
            if (width > height) {
              width = maxSize;
              height = maxSize / aspectRatio;
            } else {
              height = maxSize;
              width = maxSize * aspectRatio;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          ctx?.drawImage(img, 0, 0, width, height);
          
          finalImageData = canvas.toDataURL('image/jpeg', 0.5);
          const newSize = Math.round(finalImageData.length / 1024);
          resolve(null);
        };
        img.src = imageData;
      });
    }

    // Verificación real con AWS Rekognition
    try {
      const result = await apiService.marcarAsistencia(finalImageData);
      


      // Verificar si la persona detectada es diferente al usuario logueado usando storageService
      const usuarioActual = storageService.getUser();
      const nombreUsuarioActual = usuarioActual?.empleado ?
        `${usuarioActual.empleado.nombres} ${usuarioActual.empleado.apellidos}`.toLowerCase() :
        userData.nombre.toLowerCase();
      
      const nombreDetectado = result.data.empleado.toLowerCase();

      if (nombreDetectado !== nombreUsuarioActual) {
        // La persona detectada es diferente al usuario logueado
        setVerificationStatus("failed");
        return; // Salir de la función
      }
      
      // Éxito - mostrar confirmación (solo si la persona coincide)
      setVerificationStatus("success");
      
      // Verificar estado después del registro para actualizar la UI
      setTimeout(async () => {
        await verificarEstadoRegistro();
        
        // Si después del registro está completo, no redirigir automáticamente
        // Dejar que el usuario vea la pantalla de registro completo
        if (!registroCompleto) {
          navigate("/menu", {
            state: {
              message: `✅ ${result.msg}`,
            },
          });
        }
      }, 2000);
    } catch (error: any) {
      console.error("Error de conexión:", error);
      
      // Manejo específico para diferentes errores
      if (error.message && error.message.includes('413')) {
        console.error("❌ Error 413: Imagen demasiado grande");
        alert("La imagen es demasiado grande. Intenta con mejor iluminación para reducir el tamaño.");
        setVerificationStatus("failed");
      } else if (error.message && error.message.includes('ya completó su registro de asistencia hoy')) {

        // Verificar si la persona detectada coincide con la sesion usando storageService
        const usuarioActual = storageService.getUser();
        const nombreUsuarioActual = usuarioActual?.empleado ?
          `${usuarioActual.empleado.nombres} ${usuarioActual.empleado.apellidos}`.toLowerCase() :
          userData.nombre.toLowerCase();
        
        const nombreEnError = error.message.toLowerCase();
        
        if (nombreEnError.includes(nombreUsuarioActual.split(' ')[0]) &&
            nombreEnError.includes(nombreUsuarioActual.split(' ')[1])) {
          // Es la misma persona, mostrar como éxito
          setVerificationStatus("success");
          setTimeout(() => {
            setRegistroCompleto(true);
          }, 2000);
        } else {
          // Es una persona diferente, mostrar como error
          setVerificationStatus("failed");
        }
      } else if (error.message && error.message.includes('No se encontró coincidencia')) {
        console.error("❌ No se encontró coincidencia facial");
        setVerificationStatus("failed");
      } else {
        console.error("❌ Error general:", error.message);
        setVerificationStatus("failed");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Verificar asistencia manual (si el usuario lo necesita)
  const verifyAttendance = async () => {
    if (!capturedImage) return;
    await verifyAttendanceAuto(capturedImage);
  };

  // Reintentar
  const retry = () => {
    setVerificationStatus("idle");
    setCapturedImage(null);
    setIsProcessing(false);
    setPhotoTaken(false);
    startCamera();
  };

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Pantalla de carga mientras verificamos el estado y cargamos datos
  if (cargandoEstado || cargandoDatosUsuario) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-6">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-[#EC2028]" />
            <p className="text-gray-600">Verificando estado del registro...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Pantalla cuando el registro del día está completo
  if (registroCompleto) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
        {/* Header */}
        <div className="max-w-4xl mx-auto mb-6">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate("/menu")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al menú
            </Button>
            <img src={logo} alt="Logo SISAP" className="h-10 w-auto" />
          </div>
        </div>

        {/* Mensaje de registro completo */}
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="flex items-center justify-center gap-3">
                <CheckCircle className="h-8 w-8 text-green-600" />
                Registro Completo
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-gray-600">
                Ya has registrado tu entrada y salida para el día de hoy.
              </p>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 font-medium">
                  ¡Tu asistencia del día está completa!
                </p>
                <p className="text-green-700 text-sm mt-1">
                  Puedes revisar tus registros en el panel de empleados.
                </p>
              </div>

              <div className="pt-4">
                <Button
                  onClick={() => navigate("/menu")}
                  className="w-full bg-[#EC2028] hover:bg-[#000000]"
                >
                  Volver al menú principal
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-gray-500 text-sm">SISAP 2025</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      {/* Header */}
      <div className="max-w-4xl mx-auto mb-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate("/menu")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al menú
          </Button>
          <img src={logo} alt="Logo SISAP" className="h-10 w-auto" />
        </div>
      </div>

      {/* Contenido principal */}
      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Panel izquierdo - Información */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Información del Registro</span>
                <Badge
                  variant={registroTipo === "entrada" ? "default" : "secondary"}
                  className={
                    registroTipo === "entrada"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }
                >
                  {registroTipo === "entrada" ? "ENTRADA" : "SALIDA"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Información del empleado */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <User className="h-5 w-5 text-gray-600" />
                  <div>
                    <p className="text-sm text-gray-600">Empleado</p>
                    <p className="font-semibold">{userData.nombre}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="h-5 w-5 text-gray-600" />
                  <div>
                    <p className="text-sm text-gray-600">Fecha</p>
                    <p className="font-medium capitalize">{userData.fecha}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Clock className="h-5 w-5 text-gray-600" />
                  <div>
                    <p className="text-sm text-gray-600">Hora actual</p>
                    <p className="font-mono text-2xl font-bold text-[#EC2028]">
                      {userData.horaActual}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <MapPin className="h-5 w-5 text-gray-600" />
                  <div>
                    <p className="text-sm text-gray-600">Ubicación</p>
                    <p className="font-medium">Oficina Principal</p>
                  </div>
                </div>
              </div>

              {/* Último registro */}
              {userData.ultimoRegistro && (
                <Alert className="bg-blue-50 border-blue-200">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    Último registro hoy:{" "}
                    <strong>{userData.ultimoRegistro}</strong>
                  </AlertDescription>
                </Alert>
              )}

              {/* Nota de privacidad */}
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800 text-xs">
                  <strong>Privacidad:</strong> Tu imagen se procesa únicamente para verificación 
                  y no se almacen.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Panel derecho - Cámara y verificación */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Verificación Facial</span>
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  Sesión: {userData.nombre.split(' ')[0]}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Área de cámara */}
              <div className="relative aspect-[4/3] bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200 mb-4">
                {/* Estado inicial */}
                {!cameraActive &&
                  verificationStatus === "idle" &&
                  !cameraError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <Camera className="h-16 w-16 text-gray-400 mb-4" />
                      <p className="text-gray-600 text-center px-4">
                        Presiona el botón para iniciar la verificación
                      </p>
                    </div>
                  )}

                {/* Error de cámara */}
                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <XCircle className="h-16 w-16 text-red-500 mb-4" />
                    <p className="text-red-600 text-center px-4 mb-2">
                      No se pudo acceder a la cámara
                    </p>
                    <p className="text-gray-600 text-sm text-center px-4">
                      Verifica los permisos de tu navegador
                    </p>
                  </div>
                )}

                {/* Video en vivo */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    !cameraActive ? "hidden" : ""
                  }`}
                />

                {/* Canvas oculto */}
                <canvas ref={canvasRef} className="hidden" />

                {/* Imagen capturada */}
                {capturedImage && !cameraActive && (
                  <img
                    src={capturedImage}
                    alt="Foto capturada"
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Overlay de guía cuando la cámara está activa */}
                {cameraActive && (
                  <div className="absolute inset-0 pointer-events-none">
                    <svg className="w-full h-full">
                      <defs>
                        <mask id="hole">
                          <rect width="100%" height="100%" fill="white" />
                          <ellipse
                            cx="50%"
                            cy="50%"
                            rx="35%"
                            ry="40%"
                            fill="black"
                          />
                        </mask>
                      </defs>
                      <rect
                        width="100%"
                        height="100%"
                        fill="rgba(0, 0, 0, 0.3)"
                        mask="url(#hole)"
                      />
                      <ellipse
                        cx="50%"
                        cy="50%"
                        rx="35%"
                        ry="40%"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                        strokeDasharray="10 5"
                        className="animate-pulse"
                      />
                    </svg>
                    <div className="absolute bottom-4 left-0 right-0 text-center">
                      <p className="text-white text-sm font-medium bg-black/50 inline-block px-3 py-1 rounded">
                        Centra tu rostro - verificación automática
                      </p>
                    </div>
                  </div>
                )}

                {/* Estado de verificación */}
                {verificationStatus === "verifying" && (
                  <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
                    <Loader2 className="h-12 w-12 text-white animate-spin mb-4" />
                    <p className="text-white font-medium">
                      Verificando identidad...
                    </p>
                  </div>
                )}

                {verificationStatus === "success" && (
                  <div className="absolute inset-0 bg-green-500/90 flex flex-col items-center justify-center">
                    <CheckCircle className="h-20 w-20 text-white mb-4" />
                    <p className="text-white text-xl font-bold mb-2">
                      ¡Verificación Exitosa!
                    </p>
                    <p className="text-white text-center px-4">
                      {registroCompleto 
                        ? "Tu registro de asistencia del día ya está completo" 
                        : `${registroTipo === "entrada" ? "Entrada" : "Salida"} registrada a las ${userData.horaActual}`
                      }
                    </p>
                  </div>
                )}

                {verificationStatus === "failed" && (
                  <div className="absolute inset-0 bg-red-500/90 flex flex-col items-center justify-center">
                    <XCircle className="h-20 w-20 text-white mb-4" />
                    <p className="text-white text-xl font-bold mb-2">
                      Verificación Fallida
                    </p>
                    <p className="text-white text-center px-4 text-sm">
                      No se pudo verificar tu identidad o se detectó una persona diferente. 
                      Por favor, intenta de nuevo.
                    </p>
                  </div>
                )}
              </div>

              {/* Botones de acción */}
              <div className="space-y-3">
                {verificationStatus === "idle" && !cameraActive && (
                  <Button
                    onClick={startCamera}
                    disabled={cameraError}
                    className="w-full bg-[#EC2028] hover:bg-[#000000] h-12"
                  >
                    <Camera className="mr-2 h-5 w-5" />
                    Iniciar Verificación
                  </Button>
                )}

                {cameraActive && !photoTaken && (
                  <div className="space-y-3">
                    <Button
                      onClick={capturePhoto}
                      className="w-full bg-[#EC2028] hover:bg-[#000000] h-12"
                    >
                      <Camera className="mr-2 h-5 w-5" />
                      Capturar Foto
                    </Button>
                    <Button
                      variant="outline"
                      onClick={stopCamera}
                      className="w-full h-12"
                    >
                      Cancelar
                    </Button>
                  </div>
                )}

                {photoTaken && verificationStatus === "idle" && (
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-blue-800 text-sm text-center">
                        <Loader2 className="inline h-4 w-4 mr-2 animate-spin" />
                        Verificación automática iniciada...
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={retry}
                      className="w-full h-12"
                    >
                      <RefreshCw className="mr-2 h-5 w-5" />
                      Tomar otra foto
                    </Button>
                  </div>
                )}

                {verificationStatus === "failed" && (
                  <Button
                    onClick={retry}
                    className="w-full bg-[#EC2028] hover:bg-[#000000] h-12"
                  >
                    <RefreshCw className="mr-2 h-5 w-5" />
                    Reintentar
                  </Button>
                )}

                {/* Opción alternativa */}
                {verificationStatus === "failed" && (
                  <Button
                    variant="outline"
                    onClick={() => navigate("/asistencia/solicitar-pin")}
                    className="w-full"
                  >
                    Usar método alternativo (PIN por correo)
                  </Button>
                )}
              </div>

              {/* Instrucciones */}
              {verificationStatus === "idle" && !cameraActive && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-600">
                    <strong>Instrucciones:</strong>
                  </p>
                  <ul className="text-xs text-gray-600 mt-1 space-y-1">
                    <li>• Asegúrate de tener buena iluminación</li>
                    <li>• Mira directamente a la cámara</li>
                    <li>• Mantén una expresión neutral</li>
                    <li>• La verificación es automática tras capturar</li>
                  </ul>
                </div>
              )}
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
