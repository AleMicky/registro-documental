import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Folder,
  FolderKanban,
  FolderLock,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Power,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  FormField,
  SearchInput,
  type DataTableColumnDef,
} from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreatePlantillaMutation,
  useDeletePlantillaMutation,
  usePlantillasQuery,
  useUpdatePlantillaMutation,
} from "../hooks/usePlantillas";
import {
  type PlantillaFormValues,
  plantillaFormSchema,
} from "../schemas/plantillas.schema";
import type { CatPlantillaCarpeta } from "../types/plantillas.types";
import {
  type ActiveStatusFilter,
  CatalogStatusBadge,
  COMPACT_SEARCH_CLASS,
  COMPACT_TABLE_CLASS,
  CompactCatalogCard,
  FormSection,
  StatusFilterPills,
  SwitchCard,
} from "./CatalogosUi";

const PRESET_CONTRACT_FOLDERS = [
  { name: "01_Antecedentes", title: "Antecedentes y solicitud", breakInheritance: false },
  { name: "02_Propuestas", title: "Propuestas y evaluación", breakInheritance: true },
  { name: "03_Contrato", title: "Contrato y adendas", breakInheritance: false },
  { name: "04_Seguimiento", title: "Informes y conformidad", breakInheritance: false },
];

function PlantillaFormBody({
  plantilla,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  plantilla: CatPlantillaCarpeta | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: PlantillaFormValues) => void;
}) {
  const isEditing = Boolean(plantilla);
  const form = useForm<PlantillaFormValues>({
    resolver: zodResolver(plantillaFormSchema),
    defaultValues: {
      nombre: plantilla?.nombre ?? "",
      descripcion: plantilla?.descripcion ?? "",
      activo: plantilla?.activo ?? true,
      estructura:
        plantilla && plantilla.estructura.length > 0
          ? plantilla.estructura.map((n) => ({
              name: n.name,
              title: n.title ?? "",
              breakInheritance: Boolean(n.breakInheritance),
            }))
          : [
              {
                name: "01_Antecedentes",
                title: "Antecedentes",
                breakInheritance: false,
              },
            ],
    },
  });

  const { fields, append, remove, move, replace } = useFieldArray({
    control: form.control,
    name: "estructura",
  });

  const watchedNombre = useWatch({ control: form.control, name: "nombre" });
  const watchedEstructura = useWatch({
    control: form.control,
    name: "estructura",
  });

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title="Información general">
        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
          <FormField
            label="Nombre de la plantilla"
            htmlFor="plantilla-nombre"
            required
            error={form.formState.errors.nombre?.message}
          >
            <Input
              id="plantilla-nombre"
              placeholder="Ej. Proceso de Contratación"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("nombre")}
            />
          </FormField>

          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <SwitchCard
                id="plantilla-activo"
                title="Plantilla activa"
                description="Aplicable desde Repositorio."
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <div className="sm:col-span-2">
            <FormField
              label="Descripción"
              htmlFor="plantilla-desc"
              error={form.formState.errors.descripcion?.message}
            >
              <Input
                id="plantilla-desc"
                placeholder="Cuándo usar esta estructura de subcarpetas"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("descripcion")}
              />
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title={`Subcarpetas (${fields.length})`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!isEditing ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-primary"
              onClick={() => replace(PRESET_CONTRACT_FOLDERS)}
              disabled={isSubmitting}
            >
              <Sparkles className="size-3" />
              Cargar ejemplo
            </Button>
          ) : (
            <span />
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 gap-1 px-2.5 text-xs"
            disabled={isSubmitting}
            onClick={() =>
              append({
                name: `${String(fields.length + 1).padStart(2, "0")}_Subcarpeta`,
                title: "",
                breakInheritance: false,
              })
            }
          >
            <Plus className="size-3" />
            Agregar subcarpeta
          </Button>
        </div>

        {form.formState.errors.estructura?.message && (
          <p className="text-xs text-destructive">
            {form.formState.errors.estructura.message}
          </p>
        )}

        <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border bg-muted/20 p-2">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid gap-2 rounded-md border bg-background p-2 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-4">
                <Input
                  placeholder="01_Informes"
                  className="h-7.5 font-mono text-xs"
                  disabled={isSubmitting}
                  {...form.register(`estructura.${index}.name`)}
                />
                {form.formState.errors.estructura?.[index]?.name?.message && (
                  <p className="mt-0.5 text-[10px] text-destructive">
                    {form.formState.errors.estructura[index]?.name?.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-4">
                <Input
                  placeholder="Título descriptivo"
                  className="h-7.5 text-xs"
                  disabled={isSubmitting}
                  {...form.register(`estructura.${index}.title`)}
                />
              </div>

              <div className="flex items-center justify-between gap-1.5 sm:col-span-2">
                <span
                  className="flex items-center gap-1 text-[11px] text-muted-foreground"
                  title="Rompe herencia ACL"
                >
                  <Lock className="size-3" />
                  ACL
                </span>
                <Controller
                  control={form.control}
                  name={`estructura.${index}.breakInheritance`}
                  render={({ field: switchField }) => (
                    <Switch
                      checked={switchField.value}
                      onCheckedChange={switchField.onChange}
                      disabled={isSubmitting}
                    />
                  )}
                />
              </div>

              <div className="flex items-center justify-end gap-0.5 sm:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-muted-foreground"
                  disabled={index === 0 || isSubmitting}
                  onClick={() => move(index, index - 1)}
                  aria-label="Subir"
                >
                  <ArrowUp className="size-3" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-muted-foreground"
                  disabled={index === fields.length - 1 || isSubmitting}
                  onClick={() => move(index, index + 1)}
                  aria-label="Bajar"
                >
                  <ArrowDown className="size-3" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-destructive hover:text-destructive"
                  disabled={fields.length <= 1 || isSubmitting}
                  onClick={() => remove(index)}
                  aria-label="Quitar"
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-md border border-border/70 bg-muted/25 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-foreground">
            <Folder className="size-3.5 text-amber-600 dark:text-amber-400" />
            <span>{watchedNombre?.trim() || "Carpeta destino"}/</span>
          </div>
          <div className="mt-1 ml-2 space-y-0.5 border-l border-border/80 pl-2.5">
            {(watchedEstructura ?? []).map((node, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-1.5">
                {node.breakInheritance ? (
                  <FolderLock className="size-3 shrink-0 text-destructive" />
                ) : (
                  <Folder className="size-3 shrink-0 text-muted-foreground" />
                )}
                <span className="font-mono text-[11px] text-foreground">
                  {node.name?.trim() || `(subcarpeta ${idx + 1})`}
                </span>
                {node.title?.trim() && (
                  <span className="text-[11px] text-muted-foreground">
                    — {node.title}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </FormSection>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
          {isEditing ? "Guardar cambios" : "Crear plantilla"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function PlantillasTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatPlantillaCarpeta | null>(null);
  const [deleting, setDeleting] = useState<CatPlantillaCarpeta | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const plantillasQuery = usePlantillasQuery(false);
  const createMutation = useCreatePlantillaMutation();
  const updateMutation = useUpdatePlantillaMutation();
  const deleteMutation = useDeletePlantillaMutation();

  const items = useMemo(
    () => plantillasQuery.data ?? [],
    [plantillasQuery.data],
  );

  const activeCount = useMemo(
    () => items.filter((p) => p.activo).length,
    [items],
  );
  const inactiveCount = items.length - activeCount;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((pl) => {
      if (statusFilter === "ACTIVE" && !pl.activo) return false;
      if (statusFilter === "INACTIVE" && pl.activo) return false;
      if (!q) return true;
      return (
        pl.nombre.toLowerCase().includes(q) ||
        (pl.descripcion ?? "").toLowerCase().includes(q) ||
        pl.estructura.some((n) => n.name.toLowerCase().includes(q))
      );
    });
  }, [items, search, statusFilter]);

  const handleOpenCreate = useCallback(() => {
    setFormError(null);
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleToggleActive = useCallback(
    (plantilla: CatPlantillaCarpeta) => {
      setTogglingId(plantilla.id);
      const nextActive = !plantilla.activo;
      updateMutation.mutate(
        { id: plantilla.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Plantilla activada" : "Plantilla desactivada",
              plantilla.nombre,
            );
          },
          onError: (err) => {
            toast.error("No se pudo actualizar", getApiErrorMessage(err));
          },
          onSettled: () => setTogglingId(null),
        },
      );
    },
    [updateMutation],
  );

  const columns = useMemo<DataTableColumnDef<CatPlantillaCarpeta>[]>(
    () => [
      {
        id: "nombre",
        accessorFn: (pl) => `${pl.nombre} ${pl.descripcion ?? ""}`,
        meta: {
          label: "Plantilla",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Plantilla" />
        ),
        cell: ({ row }) => {
          const pl = row.original;
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  pl.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-amber-500/12 text-amber-600 dark:text-amber-400"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <FolderKanban className="size-3" />
              </div>
              <div className="min-w-0">
                <div className="font-medium text-foreground">{pl.nombre}</div>
                {pl.descripcion && (
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">
                    {pl.descripcion}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "subcarpetas",
        accessorFn: (pl) => pl.estructura.map((n) => n.name).join(" "),
        meta: {
          label: "Subcarpetas",
          cellClassName: "whitespace-normal",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Subcarpetas" />
        ),
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.estructura.map((node, idx) => (
              <Tooltip key={`${node.name}-${idx}`}>
                <TooltipTrigger asChild>
                  <Badge
                    variant="outline"
                    className={
                      node.breakInheritance
                        ? "h-5 cursor-default gap-1 border-destructive/35 bg-destructive/10 px-1.5 font-mono text-[10px] font-medium text-destructive"
                        : "h-5 cursor-default gap-1 px-1.5 font-mono text-[10px] font-medium"
                    }
                  >
                    {node.breakInheritance ? (
                      <Lock className="size-2.5 shrink-0" />
                    ) : (
                      <Folder className="size-2.5 shrink-0 text-muted-foreground" />
                    )}
                    {node.name}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-[11px] font-medium">
                    {node.title || node.name}
                  </p>
                  <p className="text-[10px] opacity-85">
                    {node.breakInheritance
                      ? "Rompe herencia ACL"
                      : "Hereda permisos"}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        ),
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <CatalogStatusBadge
            active={row.original.activo}
            activeLabel="Activa"
            inactiveLabel="Inactiva"
          />
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          headerClassName: "w-24 text-right",
          cellClassName: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const pl = row.original;
          const isToggling = togglingId === pl.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label={pl.activo ? "Desactivar plantilla" : "Activar plantilla"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(pl)}
              />
              <ActionIconButton
                label="Editar plantilla"
                icon={<Pencil className="size-3.5" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(pl);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar plantilla"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(pl)}
              />
            </div>
          );
        },
      },
    ],
    [handleToggleActive, togglingId],
  );

  const hasFilters = search.trim().length > 0 || statusFilter !== "ALL";

  return (
    <div className="space-y-3">
      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar plantilla o subcarpeta..."
                className={COMPACT_SEARCH_CLASS}
              />
              <StatusFilterPills
                value={statusFilter}
                onChange={setStatusFilter}
                totalCount={items.length}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
                labels={{
                  all: "Todas",
                  active: "Activas",
                  inactive: "Inactivas",
                }}
              />
            </div>
            <Button
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleOpenCreate}
            >
              <Plus className="size-3.5" />
              Nueva plantilla
            </Button>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={filteredItems}
          getRowId={(pl) => pl.id}
          isLoading={plantillasQuery.isLoading}
          errorMessage={
            plantillasQuery.isError
              ? getApiErrorMessage(plantillasQuery.error)
              : null
          }
          showColumnToggle={false}
          tableClassName={COMPACT_TABLE_CLASS}
          emptyState={
            hasFilters && items.length > 0 ? (
              <EmptyState
                icon={<FolderKanban className="size-6" />}
                title="Sin plantillas coincidentes"
                description="Ajusta la búsqueda o el filtro de estado."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<FolderKanban className="size-6" />}
                title="No hay plantillas creadas"
                description="Crea plantillas de subcarpetas y herencia ACL para aplicarlas desde Repositorio."
                action={
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleOpenCreate}
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Crear primera plantilla
                  </Button>
                }
              />
            )
          }
        />
      </CompactCatalogCard>

      <Dialog
        open={formOpen}
        onOpenChange={(next) => {
          if (!next && !createMutation.isPending && !updateMutation.isPending) {
            setFormOpen(false);
          }
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Editar plantilla: ${editing.nombre}`
                : "Nueva plantilla de carpetas"}
            </DialogTitle>
            <DialogDescription>
              Subcarpetas que se crearán automáticamente en Alfresco al aplicar
              la plantilla.
            </DialogDescription>
          </DialogHeader>

          {formOpen && (
            <PlantillaFormBody
              key={editing?.id ?? "new-plantilla"}
              plantilla={editing}
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              errorMessage={formError}
              onClose={() => setFormOpen(false)}
              onSubmit={(values) => {
                setFormError(null);
                const estructura = values.estructura.map((node) => ({
                  name: node.name,
                  title: node.title || undefined,
                  breakInheritance: node.breakInheritance || undefined,
                }));

                if (editing) {
                  updateMutation.mutate(
                    {
                      id: editing.id,
                      payload: {
                        nombre: values.nombre,
                        descripcion: values.descripcion,
                        activo: values.activo,
                        estructura,
                      },
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Plantilla actualizada", values.nombre);
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                } else {
                  createMutation.mutate(
                    {
                      nombre: values.nombre,
                      descripcion: values.descripcion || undefined,
                      activo: values.activo,
                      estructura,
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Plantilla creada", values.nombre);
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                }
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Eliminar plantilla"
        description={
          deleting ? `¿Eliminar la plantilla "${deleting.nombre}"?` : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const targetName = deleting.nombre;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Plantilla eliminada", targetName);
              setDeleting(null);
            },
            onError: (err) => {
              toast.error("Error al eliminar plantilla", getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
