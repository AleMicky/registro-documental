import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  Loader2,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useAreasQuery,
  useCreateAreaMutation,
  useDeleteAreaMutation,
  useUpdateAreaMutation,
} from "../hooks/useCatalogos";
import {
  areaFormSchema,
  type AreaFormValues,
} from "../schemas/catalogos.schema";
import type { CatArea } from "../types/catalogos.types";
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

function AreaFormBody({
  area,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  area: CatArea | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: AreaFormValues) => void;
}) {
  const isEditing = Boolean(area);
  const form = useForm<AreaFormValues>({
    resolver: zodResolver(areaFormSchema),
    defaultValues: {
      codigo: area?.codigo ?? "",
      nombre: area?.nombre ?? "",
      sigla: area?.sigla ?? "",
      descripcion: area?.descripcion ?? "",
      orden: String(area?.orden ?? 0),
      activo: area?.activo ?? true,
    },
  });

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title="Identificación">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Código"
            htmlFor="area-codigo"
            required
            hint={
              isEditing
                ? "No modificable tras crear."
                : "Ej. GER_LEGAL (sin espacios)"
            }
            error={form.formState.errors.codigo?.message}
          >
            <Input
              id="area-codigo"
              placeholder="GER_LEGAL"
              className="h-9 font-mono text-xs uppercase"
              disabled={isEditing || isSubmitting}
              {...form.register("codigo")}
            />
          </FormField>

          <FormField
            label="Sigla (opcional)"
            htmlFor="area-sigla"
            hint="Usada en correlativos con {SIGLA}"
            error={form.formState.errors.sigla?.message}
          >
            <Input
              id="area-sigla"
              placeholder="GLEG"
              className="h-9 font-mono text-xs uppercase"
              disabled={isSubmitting}
              {...form.register("sigla")}
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField
              label="Nombre del área / gerencia"
              htmlFor="area-nombre"
              required
              error={form.formState.errors.nombre?.message}
            >
              <Input
                id="area-nombre"
                placeholder="Gerencia Legal"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("nombre")}
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Descripción"
              htmlFor="area-desc"
              error={form.formState.errors.descripcion?.message}
            >
              <Input
                id="area-desc"
                placeholder="Descripción breve de la gerencia o unidad"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("descripcion")}
              />
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title="Presentación y estado">
        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
          <FormField
            label="Orden de visualización"
            htmlFor="area-orden"
            error={form.formState.errors.orden?.message}
          >
            <Input
              id="area-orden"
              type="number"
              min={0}
              max={9999}
              className="h-9"
              disabled={isSubmitting}
              {...form.register("orden")}
            />
          </FormField>

          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <SwitchCard
                id="area-activo"
                title="Área activa"
                description="Visible en formularios y búsqueda."
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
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
          {isEditing ? "Guardar cambios" : "Crear área"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AreasTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatArea | null>(null);
  const [deleting, setDeleting] = useState<CatArea | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const areasQuery = useAreasQuery(false);
  const createMutation = useCreateAreaMutation();
  const updateMutation = useUpdateAreaMutation();
  const deleteMutation = useDeleteAreaMutation();

  const items = useMemo(() => areasQuery.data ?? [], [areasQuery.data]);

  const activeCount = useMemo(
    () => items.filter((a) => a.activo).length,
    [items],
  );
  const inactiveCount = items.length - activeCount;

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((area) => {
      if (statusFilter === "ACTIVE" && !area.activo) return false;
      if (statusFilter === "INACTIVE" && area.activo) return false;
      if (!q) return true;
      return (
        area.nombre.toLowerCase().includes(q) ||
        area.codigo.toLowerCase().includes(q) ||
        (area.sigla ?? "").toLowerCase().includes(q) ||
        (area.descripcion ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter]);

  const handleOpenCreate = useCallback(() => {
    setFormError(null);
    setEditing(null);
    setFormOpen(true);
  }, []);

  const handleToggleActive = useCallback(
    (area: CatArea) => {
      setTogglingId(area.id);
      const nextActive = !area.activo;
      updateMutation.mutate(
        { id: area.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Área activada" : "Área desactivada",
              area.nombre,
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

  const columns = useMemo<DataTableColumnDef<CatArea>[]>(
    () => [
      {
        accessorKey: "orden",
        meta: {
          label: "Orden",
          headerClassName: "w-14",
          cellClassName: "font-mono text-[11px] text-muted-foreground tabular-nums",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="#" />
        ),
        cell: ({ row }) => row.original.orden,
      },
      {
        id: "nombre",
        accessorFn: (area) =>
          `${area.nombre} ${area.codigo} ${area.sigla ?? ""} ${area.descripcion ?? ""}`,
        meta: {
          label: "Área / Gerencia",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Área / Gerencia" />
        ),
        cell: ({ row }) => {
          const area = row.original;
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  area.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-primary/10 text-primary"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <Building2 className="size-3" />
              </div>
              <div className="min-w-0">
                <div className="font-medium text-foreground">{area.nombre}</div>
                {area.descripcion && (
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">
                    {area.descripcion}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "codigo",
        meta: { label: "Código" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Código" />
        ),
        cell: ({ row }) => (
          <code className="rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
            {row.original.codigo}
          </code>
        ),
      },
      {
        accessorKey: "sigla",
        meta: { label: "Sigla" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Sigla" />
        ),
        cell: ({ row }) =>
          row.original.sigla ? (
            <Badge
              variant="outline"
              className="h-5 font-mono text-[10px] font-medium"
            >
              {row.original.sigla}
            </Badge>
          ) : (
            <span className="text-muted-foreground/50">—</span>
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
          const area = row.original;
          const isToggling = togglingId === area.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label={area.activo ? "Desactivar área" : "Activar área"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(area)}
              />
              <ActionIconButton
                label="Editar área"
                icon={<Pencil className="size-3.5" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(area);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar área"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(area)}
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
                placeholder="Buscar código, nombre o sigla..."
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
              Nueva área
            </Button>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={filteredItems}
          getRowId={(area) => area.id}
          isLoading={areasQuery.isLoading}
          errorMessage={
            areasQuery.isError ? getApiErrorMessage(areasQuery.error) : null
          }
          initialSorting={[{ id: "orden", desc: false }]}
          showColumnToggle={false}
          tableClassName={COMPACT_TABLE_CLASS}
          emptyState={
            hasFilters && items.length > 0 ? (
              <EmptyState
                icon={<Building2 className="size-6" />}
                title="Sin áreas coincidentes"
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
                icon={<Building2 className="size-6" />}
                title="No hay áreas registradas"
                description="Crea las gerencias o unidades oficiales para clasificar documentos."
                action={
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleOpenCreate}
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Crear primera área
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
        <DialogContent className="w-[95vw] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `Editar área: ${editing.nombre}` : "Nueva área / gerencia"}
            </DialogTitle>
            <DialogDescription>
              Las áreas activas aparecerán en carga, ficha y búsqueda global.
            </DialogDescription>
          </DialogHeader>

          {formOpen && (
            <AreaFormBody
              key={editing?.id ?? "new-area"}
              area={editing}
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              errorMessage={formError}
              onClose={() => setFormOpen(false)}
              onSubmit={(values) => {
                setFormError(null);
                const orden = values.orden ? Number(values.orden) : 0;
                if (editing) {
                  updateMutation.mutate(
                    {
                      id: editing.id,
                      payload: {
                        nombre: values.nombre,
                        sigla: values.sigla,
                        descripcion: values.descripcion,
                        orden,
                        activo: values.activo,
                      },
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Área actualizada", values.nombre);
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                } else {
                  createMutation.mutate(
                    {
                      codigo: values.codigo.toUpperCase(),
                      nombre: values.nombre,
                      sigla: values.sigla
                        ? values.sigla.toUpperCase()
                        : undefined,
                      descripcion: values.descripcion || undefined,
                      orden,
                      activo: values.activo,
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        toast.success("Área creada", values.nombre);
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
        title="Eliminar área del catálogo"
        description={
          deleting
            ? `¿Eliminar "${deleting.nombre}"? Los documentos ya registrados conservarán su valor histórico.`
            : ""
        }
        confirmLabel="Eliminar"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          const targetName = deleting.nombre;
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              toast.success("Área eliminada", targetName);
              setDeleting(null);
            },
            onError: (err) => {
              toast.error("Error al eliminar área", getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
