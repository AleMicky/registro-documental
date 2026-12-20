import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActionIconButton,
  ConfirmDialog,
  DataTable,
  DataTableCard,
  DataTableColumnHeader,
  EmptyState,
  ErrorAlert,
  FormField,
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
import { getApiErrorMessage } from "@/lib/api";
import {
  useAreasQuery,
  useCreateAreaMutation,
  useDeleteAreaMutation,
  useUpdateAreaMutation,
} from "../hooks/useCatalogos";
import { areaFormSchema, type AreaFormValues } from "../schemas/catalogos.schema";
import type { CatArea } from "../types/catalogos.types";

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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Código"
          htmlFor="area-codigo"
          required
          error={form.formState.errors.codigo?.message}
        >
          <Input
            id="area-codigo"
            placeholder="GER_LEGAL"
            disabled={isEditing || isSubmitting}
            {...form.register("codigo")}
          />
        </FormField>

        <FormField
          label="Sigla (opcional)"
          htmlFor="area-sigla"
          error={form.formState.errors.sigla?.message}
        >
          <Input
            id="area-sigla"
            placeholder="GLEG"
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
              disabled={isSubmitting}
              {...form.register("nombre")}
            />
          </FormField>
        </div>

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
            disabled={isSubmitting}
            {...form.register("orden")}
          />
        </FormField>

        <div className="flex items-center justify-between rounded-md border px-3 py-2">
          <span className="text-sm font-medium">Área activa</span>
          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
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
              disabled={isSubmitting}
              {...form.register("descripcion")}
            />
          </FormField>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          {isEditing ? "Guardar cambios" : "Crear área"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AreasTab() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatArea | null>(null);
  const [deleting, setDeleting] = useState<CatArea | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const areasQuery = useAreasQuery(false);
  const createMutation = useCreateAreaMutation();
  const updateMutation = useUpdateAreaMutation();
  const deleteMutation = useDeleteAreaMutation();

  const items = areasQuery.data ?? [];

  const columns = useMemo<DataTableColumnDef<CatArea>[]>(
    () => [
      {
        accessorKey: "codigo",
        meta: {
          label: "Código",
          cellClassName: "font-mono text-xs",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Código" />
        ),
        cell: ({ row }) => row.original.codigo,
      },
      {
        id: "nombre",
        accessorFn: (area) => `${area.nombre} ${area.descripcion ?? ""}`,
        meta: {
          label: "Nombre",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Nombre" />
        ),
        cell: ({ row }) => {
          const area = row.original;
          return (
            <div>
              <div className="font-medium">{area.nombre}</div>
              {area.descripcion && (
                <div className="text-xs text-muted-foreground">
                  {area.descripcion}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "sigla",
        meta: {
          label: "Sigla",
          cellClassName: "font-mono text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Sigla" />
        ),
        cell: ({ row }) => row.original.sigla ?? "—",
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <Badge variant={row.original.activo ? "secondary" : "outline"}>
            {row.original.activo ? "Activa" : "Inactiva"}
          </Badge>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: {
          label: "Acciones",
          className: "text-right",
        },
        header: "Acciones",
        cell: ({ row }) => {
          const area = row.original;
          return (
            <div className="inline-flex items-center gap-1">
              <ActionIconButton
                label="Editar área"
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(area);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar área"
                icon={<Trash2 className="size-4" />}
                destructive
                onClick={() => setDeleting(area)}
              />
            </div>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}
      {actionSuccess && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-700 dark:text-emerald-400">
          {actionSuccess}
        </div>
      )}

      <DataTableCard
        title="Áreas y Gerencias"
        description={`${items.length} área(s) registradas para clasificación documental`}
        filters={
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setActionError(null);
                setActionSuccess(null);
                setFormError(null);
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 size-4" />
              Nueva área
            </Button>
          </div>
        }
        isLoading={areasQuery.isLoading}
        errorMessage={
          areasQuery.isError ? getApiErrorMessage(areasQuery.error) : null
        }
      >
        <DataTable
          columns={columns}
          data={items}
          getRowId={(area) => area.id}
          searchable
          searchPlaceholder="Buscar por código, nombre o sigla..."
          emptyState={
            <EmptyState
              icon={<Building2 className="size-10" />}
              title="No hay áreas registradas"
              description="Crea las gerencias o unidades oficiales para estandarizar el campo Área en documentos y búsquedas."
            />
          }
        />
      </DataTableCard>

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
              {editing ? "Editar área / gerencia" : "Nueva área / gerencia"}
            </DialogTitle>
            <DialogDescription>
              Las áreas activas aparecerán en los formularios de carga, ficha y
              búsqueda global.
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
                        setActionSuccess("Área actualizada correctamente.");
                      },
                      onError: (err) => setFormError(getApiErrorMessage(err)),
                    },
                  );
                } else {
                  createMutation.mutate(
                    {
                      codigo: values.codigo,
                      nombre: values.nombre,
                      sigla: values.sigla || undefined,
                      descripcion: values.descripcion || undefined,
                      orden,
                      activo: values.activo,
                    },
                    {
                      onSuccess: () => {
                        setFormOpen(false);
                        setActionSuccess("Área creada correctamente.");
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
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              setActionSuccess(`Área "${deleting.nombre}" eliminada.`);
              setDeleting(null);
            },
            onError: (err) => {
              setActionError(getApiErrorMessage(err));
              setDeleting(null);
            },
          });
        }}
      />
    </div>
  );
}
