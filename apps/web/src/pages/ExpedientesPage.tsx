import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FolderOpen,
  FolderPlus,
  Loader2,
  Pencil,
  Search,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/api";
import { checkAlfrescoHealth } from "@/services/documentos.service";
import {
  createExpediente,
  deleteExpediente,
  listExpedientes,
  updateExpediente,
  type Expediente,
  type ExpedienteEstado,
} from "@/services/expedientes.service";

const ESTADOS: ExpedienteEstado[] = [
  "BORRADOR",
  "EN_TRAMITE",
  "ARCHIVADO",
  "CERRADO",
];

const ESTADO_LABELS: Record<ExpedienteEstado, string> = {
  BORRADOR: "Borrador",
  EN_TRAMITE: "En trámite",
  ARCHIVADO: "Archivado",
  CERRADO: "Cerrado",
};

const ESTADO_VARIANTS: Record<
  ExpedienteEstado,
  "default" | "secondary" | "outline" | "destructive"
> = {
  BORRADOR: "secondary",
  EN_TRAMITE: "default",
  ARCHIVADO: "outline",
  CERRADO: "outline",
};

const createSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, "El código es obligatorio.")
    .max(80, "Máximo 80 caracteres."),
  titulo: z
    .string()
    .trim()
    .min(1, "El título es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  descripcion: z.string().trim().optional(),
  estado: z.enum(["BORRADOR", "EN_TRAMITE", "ARCHIVADO", "CERRADO"]),
});

type CreateFormValues = z.infer<typeof createSchema>;

const editSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "El título es obligatorio.")
    .max(255, "Máximo 255 caracteres."),
  descripcion: z.string().trim().optional(),
  estado: z.enum(["BORRADOR", "EN_TRAMITE", "ARCHIVADO", "CERRADO"]),
});

type EditFormValues = z.infer<typeof editSchema>;

export function ExpedientesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState<string>("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Expediente | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const alfrescoHealthQuery = useQuery({
    queryKey: ["alfresco", "health"],
    queryFn: checkAlfrescoHealth,
    retry: false,
    staleTime: 30_000,
  });

  const expedientesQuery = useQuery({
    queryKey: ["expedientes", { page, search, estadoFilter }],
    queryFn: () =>
      listExpedientes({
        page,
        limit: 15,
        search: search.trim() || undefined,
        estado:
          estadoFilter === "ALL"
            ? undefined
            : (estadoFilter as ExpedienteEstado),
      }),
  });

  const createForm = useForm<CreateFormValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      codigo: "",
      titulo: "",
      descripcion: "",
      estado: "BORRADOR",
    },
  });

  const editForm = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      titulo: "",
      descripcion: "",
      estado: "BORRADOR",
    },
  });

  const createMutation = useMutation({
    mutationFn: createExpediente,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expedientes"] });
      createForm.reset();
      setIsCreateOpen(false);
      setActionError(null);
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: EditFormValues }) =>
      updateExpediente(id, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expedientes"] });
      setEditing(null);
      setActionError(null);
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteExpediente(id, false),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expedientes"] });
      setActionError(null);
    },
    onError: (error) => setActionError(getApiErrorMessage(error)),
  });

  const openEditDialog = (exp: Expediente) => {
    setActionError(null);
    setEditing(exp);
    editForm.reset({
      titulo: exp.titulo,
      descripcion: exp.descripcion ?? "",
      estado: exp.estado,
    });
  };

  const handleDelete = (exp: Expediente) => {
    const confirmed = window.confirm(
      `¿Eliminar el expediente "${exp.codigo}" y mover su carpeta en Alfresco a la papelera?`,
    );
    if (confirmed) {
      deleteMutation.mutate(exp.id);
    }
  };

  const items = expedientesQuery.data?.data ?? [];
  const meta = expedientesQuery.data?.meta;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Expedientes
            </h1>
            {alfrescoHealthQuery.data?.status === "up" && (
              <Badge variant="outline" className="gap-1 text-emerald-600">
                <CheckCircle2 className="size-3.5" />
                Alfresco conectado
              </Badge>
            )}
            {alfrescoHealthQuery.data?.status === "down" && (
              <Badge variant="destructive" className="gap-1">
                <WifiOff className="size-3.5" />
                Alfresco desconectado
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Administración de expedientes institucionales sincronizados con
            Alfresco.
          </p>
        </div>

        <Button
          onClick={() => {
            setActionError(null);
            createForm.reset();
            setIsCreateOpen(true);
          }}
        >
          <FolderPlus className="mr-2 size-4" />
          Nuevo expediente
        </Button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Listado de expedientes</CardTitle>
              <CardDescription>
                {meta
                  ? `${meta.total} expediente(s) registrado(s)`
                  : "Cargando registros..."}
              </CardDescription>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por código o título..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-8"
                />
              </div>

              <Select
                value={estadoFilter}
                onValueChange={(value) => {
                  setEstadoFilter(value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Filtrar estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos los estados</SelectItem>
                  {ESTADOS.map((estado) => (
                    <SelectItem key={estado} value={estado}>
                      {ESTADO_LABELS[estado]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {expedientesQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : expedientesQuery.isError ? (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <span>{getApiErrorMessage(expedientesQuery.error)}</span>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FolderOpen className="mb-3 size-10 text-muted-foreground/50" />
              <p className="text-sm font-medium text-foreground">
                No se encontraron expedientes
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Crea un nuevo expediente para generar automáticamente su carpeta
                en Alfresco.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Ruta Alfresco
                      </TableHead>
                      <TableHead className="hidden sm:table-cell">
                        Creado
                      </TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((exp) => (
                      <TableRow key={exp.id}>
                        <TableCell className="font-mono text-xs font-medium">
                          {exp.codigo}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {exp.titulo}
                          </div>
                          {exp.descripcion && (
                            <p className="line-clamp-1 text-xs text-muted-foreground">
                              {exp.descripcion}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={ESTADO_VARIANTS[exp.estado]}>
                            {ESTADO_LABELS[exp.estado]}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden max-w-[220px] truncate text-xs text-muted-foreground md:table-cell">
                          {exp.alfrescoPath ?? "—"}
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                          {new Date(exp.createdAt).toLocaleDateString("es-BO")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              asChild
                              title="Ver documentos del expediente"
                            >
                              <Link to={`/documentos?expedienteId=${exp.id}`}>
                                <FileText className="size-4" />
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(exp)}
                              title="Editar expediente"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(exp)}
                              disabled={deleteMutation.isPending}
                              title="Eliminar expediente"
                            >
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {meta && meta.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Página {meta.page} de {meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog Crear Expediente */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo expediente</DialogTitle>
            <DialogDescription>
              Se registrará en PostgreSQL y se creará su carpeta en Alfresco.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={createForm.handleSubmit((values) =>
              createMutation.mutate(values),
            )}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="exp-codigo">Código</Label>
              <Input
                id="exp-codigo"
                placeholder="EXP-2026-0001"
                {...createForm.register("codigo")}
              />
              {createForm.formState.errors.codigo && (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.codigo.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="exp-titulo">Título</Label>
              <Input
                id="exp-titulo"
                placeholder="Contratación de servicios..."
                {...createForm.register("titulo")}
              />
              {createForm.formState.errors.titulo && (
                <p className="text-xs text-destructive">
                  {createForm.formState.errors.titulo.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="exp-descripcion">Descripción (opcional)</Label>
              <Input
                id="exp-descripcion"
                placeholder="Detalle del expediente"
                {...createForm.register("descripcion")}
              />
            </div>

            <div className="space-y-2">
              <Label>Estado inicial</Label>
              <Controller
                control={createForm.control}
                name="estado"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS.map((estado) => (
                        <SelectItem key={estado} value={estado}>
                          {ESTADO_LABELS[estado]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Crear expediente
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Editar Expediente */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar expediente {editing?.codigo}</DialogTitle>
            <DialogDescription>
              Los cambios de título y descripción se sincronizan con Alfresco.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={editForm.handleSubmit((values) => {
              if (editing) {
                updateMutation.mutate({ id: editing.id, values });
              }
            })}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="edit-titulo">Título</Label>
              <Input id="edit-titulo" {...editForm.register("titulo")} />
              {editForm.formState.errors.titulo && (
                <p className="text-xs text-destructive">
                  {editForm.formState.errors.titulo.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-descripcion">Descripción</Label>
              <Input
                id="edit-descripcion"
                {...editForm.register("descripcion")}
              />
            </div>

            <div className="space-y-2">
              <Label>Estado</Label>
              <Controller
                control={editForm.control}
                name="estado"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS.map((estado) => (
                        <SelectItem key={estado} value={estado}>
                          {ESTADO_LABELS[estado]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Guardar cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
