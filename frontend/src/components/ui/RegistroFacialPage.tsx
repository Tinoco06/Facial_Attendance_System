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
import { Camera, RefreshCw, Check, Info } from "lucide-react";
import logo from "@/assets/logo.png";

export default function RegistroFacialPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [photoTaken, setPhotoTaken] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Obtener datos del paso anterior
  const email = location.state?.email;
  const usuario_id = location.state?.usuario_id;
  const empleado_id = location.state?.empleado_id;

  // Redirigir si no hay datos necesarios
  useEffect(() => {
    if (!email || !usuario_id) {
      navigate("/registro");
    }
  }, [email, usuario_id, navigate]);

  // Iniciar cámara
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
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
      setCameraActive(false);
    }
  };

  // Capturar foto
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const imageData = canvasRef.current.toDataURL("image/jpeg");
        setCapturedImage(imageData);
        setPhotoTaken(true);
        stopCamera();
      }
    }
  };

  // Reintentar foto
  const retakePhoto = () => {
    setPhotoTaken(false);
    setCapturedImage(null);
    startCamera();
  };

  // Completar registro
  const handleComplete = async () => {
    if (!capturedImage || !empleado_id) {
      setError("No hay imagen capturada o ID de empleado");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Registrar rostro con AWS Rekognition
      const response = await fetch('http://localhost:3003/reconocimiento-facial/registrar-rostro', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          empleado_id: empleado_id,
          imagen_base64: capturedImage
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Éxito - mostrar modal de éxito
        setSuccess(true);
      } else {
        // Error en la respuesta
        setError(result.msg || "Error al registrar el rostro");
      }
    } catch (error) {
      console.error("Error:", error);
      setError("Error de conexión. Verifica tu conexión a internet.");
    } finally {
      setIsLoading(false);
    }
  };

  // Función para redirigir al login después del registro exitoso
  const redirectToLogin = () => {
    // Limpiar datos de registro temporal
    localStorage.removeItem('registrationToken');
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    navigate("/", {
      state: {
        message: "¡Registro completado exitosamente! Inicia sesión con tu correo y contraseña."
      }
    });
  };

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-muted p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="mb-4">
            <img src={logo} alt="Logo SISAP" className="mx-auto h-16 w-auto" />
          </div>
          <CardTitle>Registro Facial</CardTitle>
          <CardDescription>
            Configura el reconocimiento facial para un acceso más rápido
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Información */}
          <Alert className="bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              El registro facial te permitirá marcar entrada/salida más
              rápidamente. Asegurate de tener una buena iluminación.
            </AlertDescription>
          </Alert>

          {/* Error */}
          {error && (
            <Alert className="bg-red-50 border-red-200">
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {/* Área de cámara */}
          <div className="relative mx-auto w-full max-w-md aspect-[4/3] bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200">
            {!cameraActive && !photoTaken && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Camera className="h-16 w-16 text-gray-400 mb-4" />
                <p className="text-gray-600 text-center px-4">
                  Haz clic en "Iniciar Cámara" para comenzar
                </p>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-red-600 text-center px-4 mb-4">
                  No se pudo acceder a la cámara
                </p>
                <p className="text-gray-600 text-sm text-center px-4">
                  Por favor, verifica los permisos de tu navegador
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

            {/* Canvas oculto para captura */}
            <canvas ref={canvasRef} className="hidden" />

            {/* Imagen capturada */}
            {photoTaken && capturedImage && (
              <img
                src={capturedImage}
                alt="Foto capturada"
                className="w-full h-full object-cover"
              />
            )}

            {/* Overlay con círculo guía */}
            {cameraActive && !photoTaken && (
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
                  />
                </svg>
                <p className="absolute bottom-4 left-0 right-0 text-center text-white text-sm font-medium">
                  Centra tu rostro en el círculo
                </p>
              </div>
            )}

            {/* Indicador de foto tomada */}
            {photoTaken && (
              <div className="absolute top-4 right-4 bg-green-500 text-white p-2 rounded-full">
                <Check className="h-5 w-5" />
              </div>
            )}
          </div>

          {/* Controles */}
          <div className="flex gap-3">
            {!cameraActive && !photoTaken && (
              <Button
                onClick={startCamera}
                disabled={cameraError}
                className="w-full bg-[#EC2028] hover:bg-[#000000]"
              >
                <Camera className="mr-2 h-4 w-4" />
                Iniciar Cámara
              </Button>
            )}

            {cameraActive && !photoTaken && (
              <>
                <Button
                  variant="outline"
                  onClick={stopCamera}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={capturePhoto}
                  className="flex-1 bg-[#EC2028] hover:bg-[#000000]"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Capturar Foto
                </Button>
              </>
            )}

            {photoTaken && (
              <>
                <Button
                  variant="outline"
                  onClick={retakePhoto}
                  className="flex-1"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reintentar
                </Button>
                <Button
                  onClick={handleComplete}
                  disabled={isLoading}
                  className="flex-1 bg-[#EC2028] hover:bg-[#000000]"
                >
                  {isLoading ? (
                    "Guardando..."
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Completar Registro
                    </>
                  )}
                </Button>
              </>
            )}
          </div>

        </CardContent>
      </Card>

      {/* Modal de éxito */}
      {success && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mb-4">
                <div className="mx-auto h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
                  <Check className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <CardTitle className="text-green-600">¡Registro Completado!</CardTitle>
              <CardDescription>
                Tu registro facial ha sido configurado exitosamente
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <Info className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  Serás redirigido al inicio de sesión para que puedas ingresar 
                  con tu correo y contraseña que acabas de crear.
                </AlertDescription>
              </Alert>

              <Button
                onClick={redirectToLogin}
                className="w-full bg-[#EC2028] hover:bg-[#000000]"
              >
                Ir al Inicio de Sesión
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="text-muted-foreground text-center text-xs mt-4">
        SISAP 2025
      </div>
    </div>
  );
}
