import { Button } from "@/components/ui/shadcn/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BackButtonProps {
  to: string;
  label?: string;
  variant?: "outline" | "ghost" | "default";
  className?: string;
}

/**
 * Componente reutilizable para botones de navegacion "Volver"
 * Centraliza la logica de navegacion hacia atras evitando duplicacion
 */
export const BackButton = ({
  to,
  label = "Volver",
  variant = "outline",
  className = ""
}: BackButtonProps) => {
  const navigate = useNavigate();

  return (
    <Button
      variant={variant}
      onClick={() => navigate(to)}
      className={`flex items-center gap-2 ${className}`}
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Button>
  );
};
