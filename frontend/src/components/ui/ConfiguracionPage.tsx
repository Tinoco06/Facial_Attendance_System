import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/shadcn/card";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/shadcn/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/shadcn/table";
import {
  ArrowLeft,
  Building,
  MapPin,
  Globe,
  Briefcase,
  Clock,
  Plus,
  Edit,
  Trash2,
  Search,
  Loader2,
  Settings,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { apiService } from "@/services/api";
import logo from "@/assets/logo.png";

interface CatalogItem {
  id: number;
  nombre: string;
  createdAt?: string;
  updatedAt?: string;
  // Campos específicos para asociaciones
  pais_id?: number;
  departamento_id?: number;
  direccion?: string;
  descripcion?: string;
}

type CatalogType =
  | "departamentos"
  | "lugares"
  | "paises"
  | "cargos"
  | "modalidades";

export default function ConfiguracionPage() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] =
    useState<CatalogType>("departamentos");
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState<CatalogItem[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [itemName, setItemName] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Estados para asociaciones
  const [paises, setPaises] = useState<CatalogItem[]>([]);
  const [departamentos, setDepartamentos] = useState<CatalogItem[]>([]);
  const [selectedPaisId, setSelectedPaisId] = useState<number | null>(null);
  const [selectedDepartamentoId, setSelectedDepartamentoId] = useState<number | null>(null);
  const [itemDescription, setItemDescription] = useState("");

  // Configuración de secciones
  const sections: Record<string, {
    title: string;
    icon: any;
    color: string;
    bgColor: string;
    apiMethod: {
      get: () => Promise<any>;
      create: (nombre: string, asociacionId?: number, descripcion?: string) => Promise<any>;
      update: (id: number, nombre: string, asociacionId?: number, descripcion?: string) => Promise<any>;
      delete: (id: number) => Promise<any>;
    };
    requiresAssociation?: 'pais' | 'departamento';
    hasDescription?: boolean;
  }> = {
    departamentos: {
      title: "Departamentos",
      icon: Building,
      color: "text-blue-600",
      bgColor: "bg-blue-50 hover:bg-blue-100",
      apiMethod: {
        get: async () => {
          const result = await apiService.obtenerCatalogosEmpleados();
          return { data: result.data.departamentos };
        },
        create: (nombre: string) => apiService.crearDepartamento(nombre),
        update: (id: number, nombre: string) =>
          apiService.actualizarDepartamento(id, nombre),
        delete: (id: number) => apiService.eliminarDepartamento(id),
      },
    },
    lugares: {
      title: "Lugares de Trabajo",
      icon: MapPin,
      color: "text-green-600",
      bgColor: "bg-green-50 hover:bg-green-100",
      apiMethod: {
        get: async () => {
          const result = await apiService.obtenerCatalogosEmpleados();
          return { data: result.data.lugaresTrabajo };
        },
        create: (nombre: string, paisId?: number, descripcion?: string) => apiService.crearLugarTrabajo({
          nombre,
          pais_id: paisId,
          direccion: descripcion
        }),
        update: (id: number, nombre: string, paisId?: number, descripcion?: string) =>
          apiService.actualizarLugarTrabajo(id, {
            nombre,
            pais_id: paisId,
            direccion: descripcion
          }),
        delete: (id: number) => apiService.eliminarLugarTrabajo(id),
      },
      requiresAssociation: 'pais',
      hasDescription: true,
    },
    paises: {
      title: "Países",
      icon: Globe,
      color: "text-purple-600",
      bgColor: "bg-purple-50 hover:bg-purple-100",
      apiMethod: {
        get: async () => {
          const result = await apiService.obtenerCatalogosEmpleados();
          return { data: result.data.paises };
        },
        create: (nombre: string) =>
          apiService.crearPais({
            nombre,
            zona_horaria: "America/Tegucigalpa",
          }),
        update: (id: number, nombre: string) =>
          apiService.actualizarPais(id, { nombre }),
        delete: (id: number) => apiService.eliminarPais(id),
      },
    },
    cargos: {
      title: "Cargos",
      icon: Briefcase,
      color: "text-orange-600",
      bgColor: "bg-orange-50 hover:bg-orange-100",
      apiMethod: {
        get: async () => {
          const result = await apiService.obtenerCatalogosEmpleados();
          return { data: result.data.cargos };
        },
        create: (nombre: string, departamentoId?: number, descripcion?: string) => apiService.crearCargo(nombre, departamentoId, descripcion),
        update: (id: number, nombre: string, departamentoId?: number, descripcion?: string) =>
          apiService.actualizarCargo(id, {
            nombre,
            departamento_id: departamentoId,
            descripcion
          }),
        delete: (id: number) => apiService.eliminarCargo(id),
      },
      requiresAssociation: 'departamento',
      hasDescription: true,
    },
    modalidades: {
      title: "Modalidades de Trabajo",
      icon: Clock,
      color: "text-teal-600",
      bgColor: "bg-teal-50 hover:bg-teal-100",
      apiMethod: {
        get: async () => {
          const result = await apiService.obtenerCatalogosEmpleados();
          return { data: result.data.modalidadesTrabajo };
        },
        create: (nombre: string) => apiService.crearModalidadTrabajo(nombre),
        update: (id: number, nombre: string) =>
          apiService.actualizarModalidadTrabajo(id, { nombre }),
        delete: (id: number) => apiService.eliminarModalidadTrabajo(id),
      },
    },
  };

  const currentSection = sections[activeSection];

  // Función para generar el nombre singular correcto para el placeholder
  const getSingularForm = (title: string): string => {
    const lower = title.toLowerCase();
    switch (lower) {
      case 'departamentos': return 'departamento';
      case 'países': return 'país';
      case 'lugares de trabajo': return 'lugar de trabajo';
      case 'cargos': return 'cargo';
      case 'modalidades de trabajo': return 'modalidad de trabajo';
      default: return lower.slice(0, -1); // fallback
    }
  };

  // Cargar datos de la sección activa
  useEffect(() => {
    loadData();
  }, [activeSection]);

  // Cargar listas para asociaciones
  useEffect(() => {
    const loadAssociationData = async () => {
      try {
        const result = await apiService.obtenerCatalogosEmpleados();
        setPaises(result.data.paises);
        setDepartamentos(result.data.departamentos);
      } catch (error) {
        console.error('Error loading association data:', error);
      }
    };
    loadAssociationData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const result = await currentSection.apiMethod.get();
      setData(result.data);
    } catch (error: any) {
      setMessage({
        type: "error",
        text: error.message || "Error al cargar datos",
      });
    } finally {
      setLoading(false);
    }
  };

  // Filtrar datos por término de búsqueda
  const filteredData = data.filter((item) =>
    item.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (item: CatalogItem) => {
    setEditingItem(item);
    setItemName(item.nombre);
    setSelectedPaisId(item.pais_id || null);
    setSelectedDepartamentoId(item.departamento_id || null);
    setItemDescription(item.descripcion || item.direccion || "");
    setModalError(null);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingItem(null);
    setItemName("");
    setSelectedPaisId(null);
    setSelectedDepartamentoId(null);
    setItemDescription("");
    setModalError(null);
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      setModalError(null);
      setIsSaving(true);

      if (!itemName.trim()) {
        setModalError("El nombre es requerido");
        return;
      }

      if (itemName.trim().length < 3) {
        setModalError("El nombre debe tener al menos 3 caracteres");
        return;
      }

      // Validar asociación si es requerida
      if (currentSection.requiresAssociation === 'pais' && !selectedPaisId) {
        setModalError('Debes seleccionar un país');
        return;
      }
      
      if (currentSection.requiresAssociation === 'departamento' && !selectedDepartamentoId) {
        setModalError('Debes seleccionar un departamento');
        return;
      }

      if (editingItem) {
        // Actualizar
        if (currentSection.requiresAssociation === 'pais') {
          await currentSection.apiMethod.update(editingItem.id, itemName.trim(), selectedPaisId!, currentSection.hasDescription ? itemDescription.trim() : undefined);
        } else if (currentSection.requiresAssociation === 'departamento') {
          await currentSection.apiMethod.update(editingItem.id, itemName.trim(), selectedDepartamentoId!, currentSection.hasDescription ? itemDescription.trim() : undefined);
        } else {
          await currentSection.apiMethod.update(editingItem.id, itemName.trim(), undefined, currentSection.hasDescription ? itemDescription.trim() : undefined);
        }
        setMessage({
          type: "success",
          text: `${currentSection.title} actualizado correctamente`,
        });
      } else {
        // Crear
        if (currentSection.requiresAssociation === 'pais') {
          await currentSection.apiMethod.create(itemName.trim(), selectedPaisId!, currentSection.hasDescription ? itemDescription.trim() : undefined);
        } else if (currentSection.requiresAssociation === 'departamento') {
          await currentSection.apiMethod.create(itemName.trim(), selectedDepartamentoId!, currentSection.hasDescription ? itemDescription.trim() : undefined);
        } else {
          await currentSection.apiMethod.create(itemName.trim(), undefined, currentSection.hasDescription ? itemDescription.trim() : undefined);
        }
        setMessage({
          type: "success",
          text: `${currentSection.title} creado correctamente`,
        });
      }

      setIsDialogOpen(false);
      setEditingItem(null);
      setItemName("");
      setSelectedPaisId(null);
      setSelectedDepartamentoId(null);
      setItemDescription("");
      setModalError(null);
      loadData(); // Recargar datos
    } catch (error: any) {
      setModalError(error.message || "Error al guardar");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: CatalogItem) => {
    if (window.confirm(`¿Estás seguro de eliminar "${item.nombre}"?`)) {
      try {
        await currentSection.apiMethod.delete(item.id);
        setMessage({
          type: "success",
          text: `${currentSection.title} eliminado correctamente`,
        });
        loadData(); // Recargar datos
      } catch (error: any) {
        setMessage({
          type: "error",
          text: error.message || "Error al eliminar",
        });
      }
    }
  };

  // Limpiar mensaje después de 5 segundos
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white border-b px-4 md:px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/admin")}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al Panel
            </Button>
            <div className="flex items-center gap-3">
              <Settings className="h-6 w-6 text-[#EC2028]" />
              <div>
                <h1 className="text-lg md:text-xl font-semibold text-gray-800">
                  Configuración del Sistema
                </h1>
                <p className="text-sm text-gray-500">
                  Gestión de catálogos y configuraciones
                </p>
              </div>
            </div>
          </div>
          <img src={logo} alt="Logo SISAP" className="h-10 w-auto" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-4 md:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Secciones</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-1">
                {Object.entries(sections).map(([key, section]) => {
                  const Icon = section.icon;
                  const isActive = activeSection === key;

                  return (
                    <Button
                      key={key}
                      variant="ghost"
                      className={`w-full justify-start p-3 h-auto ${
                        isActive
                          ? `${section.bgColor} ${section.color} border-l-4 border-current`
                          : "hover:bg-gray-50"
                      }`}
                      onClick={() => setActiveSection(key as CatalogType)}
                    >
                      <Icon
                        className={`h-4 w-4 mr-3 ${
                          isActive ? section.color : "text-gray-500"
                        }`}
                      />
                      <div className="text-left">
                        <p
                          className={`text-sm font-medium ${
                            isActive ? section.color : "text-gray-700"
                          }`}
                        >
                          {section.title}
                        </p>
                      </div>
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Messages */}
            {message && (
              <Alert
                className={
                  message.type === "success"
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }
              >
                {message.type === "success" ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                )}
                <AlertDescription
                  className={
                    message.type === "success"
                      ? "text-green-800"
                      : "text-red-800"
                  }
                >
                  {message.text}
                </AlertDescription>
              </Alert>
            )}

            {/* Content Header */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <currentSection.icon
                      className={`h-6 w-6 ${currentSection.color}`}
                    />
                    <div>
                      <CardTitle className="text-lg">
                        {currentSection.title}
                      </CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        Gestiona los {currentSection.title.toLowerCase()} del
                        sistema
                      </p>
                    </div>
                  </div>
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button
                        onClick={handleCreate}
                        className="bg-[#EC2028] hover:bg-[#000000]"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Agregar
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>
                          {editingItem ? "Editar" : "Crear"}{" "}
                          {currentSection.title}
                        </DialogTitle>
                      </DialogHeader>
                      <div className="space-y-6">
                        {/* Error del modal */}
                        {modalError && (
                          <Alert className="bg-red-50 border-red-200">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                            <AlertDescription className="text-red-800">
                              {modalError}
                            </AlertDescription>
                          </Alert>
                        )}

                        {/* Campo de nombre */}
                        <div className="space-y-3">
                          <Label
                            htmlFor="nombre"
                            className="text-sm font-medium"
                          >
                            Nombre *
                          </Label>
                          <Input
                            id="nombre"
                            value={itemName}
                            onChange={(e) => {
                              setItemName(e.target.value);
                              setModalError(null); // Limpiar error al escribir
                            }}
                            placeholder={`Ingresa el nombre del ${getSingularForm(currentSection.title)}`}
                            className={
                              modalError
                                ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                                : ""
                            }
                            disabled={isSaving}
                          />
                          <p className="text-xs text-gray-500">
                            Mínimo 3 caracteres
                          </p>
                        </div>

                        {/* Campo de asociación - País */}
                        {currentSection.requiresAssociation === 'pais' && (
                          <div className="space-y-3">
                            <Label className="text-sm font-medium">
                              País *
                            </Label>
                            <Select
                              value={selectedPaisId?.toString() || ""}
                              onValueChange={(value) => {
                                setSelectedPaisId(parseInt(value));
                                setModalError(null);
                              }}
                              disabled={isSaving}
                            >
                              <SelectTrigger className={
                                modalError && modalError.includes('país')
                                  ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                                  : ""
                              }>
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
                          </div>
                        )}

                        {/* Campo de asociación - Departamento */}
                        {currentSection.requiresAssociation === 'departamento' && (
                          <div className="space-y-3">
                            <Label className="text-sm font-medium">
                              Departamento *
                            </Label>
                            <Select
                              value={selectedDepartamentoId?.toString() || ""}
                              onValueChange={(value) => {
                                setSelectedDepartamentoId(parseInt(value));
                                setModalError(null);
                              }}
                              disabled={isSaving}
                            >
                              <SelectTrigger className={
                                modalError && modalError.includes('departamento')
                                  ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                                  : ""
                              }>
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
                          </div>
                        )}

                        {/* Campo de descripción */}
                        {currentSection.hasDescription && (
                          <div className="space-y-3">
                            <Label className="text-sm font-medium">
                              {activeSection === 'lugares' ? 'Dirección/Descripción' : 'Descripción'}
                            </Label>
                            <Input
                              value={itemDescription}
                              onChange={(e) => {
                                setItemDescription(e.target.value);
                                setModalError(null);
                              }}
                              placeholder={
                                activeSection === 'lugares' 
                                  ? "Ingresa la dirección o descripción (opcional)"
                                  : "Ingresa la descripción (opcional)"
                              }
                              disabled={isSaving}
                            />
                          </div>
                        )}

                        {/* Botones */}
                        <div className="flex gap-3 pt-2">
                          <Button
                            onClick={handleSave}
                            disabled={isSaving || !itemName.trim()}
                            className="flex-1 bg-[#EC2028] hover:bg-[#000000]"
                          >
                            {isSaving ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Guardando...
                              </>
                            ) : editingItem ? (
                              "Actualizar"
                            ) : (
                              "Crear"
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setIsDialogOpen(false);
                              setModalError(null);
                              setItemName("");
                              setSelectedPaisId(null);
                              setSelectedDepartamentoId(null);
                              setItemDescription("");
                            }}
                            disabled={isSaving}
                            className="flex-1"
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>

              {/* Search */}
              <CardContent>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder={`Buscar ${currentSection.title.toLowerCase()}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Data Table */}
            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-[#EC2028]" />
                    <span className="ml-2 text-gray-600">Cargando...</span>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nombre</TableHead>
                        {currentSection.requiresAssociation === 'pais' && (
                          <TableHead>País</TableHead>
                        )}
                        {currentSection.requiresAssociation === 'departamento' && (
                          <TableHead>Departamento</TableHead>
                        )}
                        {currentSection.hasDescription && (
                          <TableHead>
                            {activeSection === 'lugares' ? 'Dirección' : 'Descripción'}
                          </TableHead>
                        )}
                        <TableHead>Fecha Creación</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredData.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={
                              (currentSection.requiresAssociation ? 1 : 0) + 
                              (currentSection.hasDescription ? 1 : 0) + 3
                            }
                            className="text-center py-8 text-gray-500"
                          >
                            {searchTerm
                              ? `No se encontraron ${currentSection.title.toLowerCase()} que coincidan con "${searchTerm}"`
                              : `No hay ${currentSection.title.toLowerCase()} registrados`}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredData.map((item) => {
                          const paisNombre = item.pais_id 
                            ? paises.find(p => p.id === item.pais_id)?.nombre || 'N/A'
                            : null;
                          const departamentoNombre = item.departamento_id
                            ? departamentos.find(d => d.id === item.departamento_id)?.nombre || 'N/A'
                            : null;
                            
                          return (
                            <TableRow key={item.id} className="hover:bg-gray-50">
                              <TableCell className="font-medium">
                                {item.nombre}
                              </TableCell>
                              {currentSection.requiresAssociation === 'pais' && (
                                <TableCell>
                                  {paisNombre}
                                </TableCell>
                              )}
                              {currentSection.requiresAssociation === 'departamento' && (
                                <TableCell>
                                  {departamentoNombre}
                                </TableCell>
                              )}
                              {currentSection.hasDescription && (
                                <TableCell>
                                  {item.descripcion || item.direccion || 'N/A'}
                                </TableCell>
                              )}
                              <TableCell>
                                {item.createdAt
                                  ? new Date(item.createdAt).toLocaleDateString()
                                  : "N/A"}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(item)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(item)}
                                    className="text-red-600 hover:text-red-800"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-white border-t mt-8 py-4">
        <div className="text-center">
          <p className="text-gray-500 text-sm">
            SISAP 2025 - Sistema de Configuración
          </p>
        </div>
      </div>
    </div>
  );
}
