import { zodResolver } from "@hookform/resolvers/zod";
import {
  FolderKanban,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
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
  useCreatePlantillaMutation,
  useDeletePlantillaMutation,
  usePlantillasQuery,
  useUpdatePlantillaMutation,
} from "../hooks/useCatalogos";
import {
  type PlantillaFormValues,
  plantillaFormSchema,
} from "../schemas/catalogos.schema";
import type { CatPlantillaCarpeta } from "../types/catalogos.types";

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
          : [{ name: "01_Antecedentes", title: "Antecedentes", breakInheritance: false }],
    },
  });

  const { fields, append, remove } = useFieldArray({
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Nombre de la plantilla"
          htmlFor="plantilla-nombre"
          required
          error={form.formState.errors.nombre?.message}
        >
          <Input
            id="plantilla-nombre"
            placeholder="Ej. Proceso de Contratación"
            disabled={isSubmitting}
            {...form.register("nombre")}
          />
        </FormField>

        <div className="flex items-center justify-between rounded-md border px-3 py-2 self-end">
          <span className="text-sm font-medium">Plantilla activa</span>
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
            htmlFor="plantilla-desc"
            error={form.formState.errors.descripcion?.message}
          >
            <Input
              id="plantilla-desc"
              placeholder="Cuándo usar esta estructura de subcarpetas"
              disabled={isSubmitting}
              {...form.register("descripcion")}
            />
          </FormField>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">
            Subcarpetas de la plantilla ({fields.length})
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              append({ name: "", title: "", breakInheritance: false })
            }
          >
            <Plus className="mr-1.5 size-3.5" />
            Agregar subcarpeta
          </Button>
        </div>

        {form.formState.errors.estructura?.message && (
          <p className="text-xs text-destructive">
            {form.formState.errors.estructura.message}
          </p>
        )}

        <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid gap-2 rounded-md border bg-background p-2.5 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-4">
                <Input
                  placeholder="Nombre (ej. 01_Informes)"
                  {...form.register(`estructura.${index}.name`)}
                />
                {form.formState.errors.estructura?.[index]?.name?.message && (
                  <p className="mt-1 text-[11px] text-destructive">
                    {form.formState.errors.estructura[index]?.name?.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-4">
                <Input
                  placeholder="Título descriptivo (opcional)"
                  {...form.register(`estructura.${index}.title`)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 sm:col-span-3">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="size-3" />
                  Restringida
                </span>
                <Controller
                  control={form.control}
                  name={`estructura.${index}.breakInheritance`}
                  render={({ field: switchField }) => (
                    <Switch
                      checked={switchField.value}
                      onCheckedChange={switchField.onChange}
                    />
                  )}
                />
              </div>

              <div className="flex justify-end sm:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-destructive hover:text-destructive"
                  disabled={fields.length <= 1}
                  onClick={() => remove(index)}
                  aria-label="Quitar subcarpeta"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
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
          {isEditing ? "Guardar cambios" : "Crear plantilla"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function PlantillasTab() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatPlantillaCarpeta | null>(null);
  const [deleting, setDeleting] = useState<CatPlantillaCarpeta | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const plantillasQuery = usePlantillasQuery(false);
  const createMutation = useCreatePlantillaMutation();
  const updateMutation = useUpdatePlantillaMutation();
  const deleteMutation = useDeletePlantillaMutation();

  const items = plantillasQuery.data ?? [];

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
            <div>
              <div className="font-medium">{pl.nombre}</div>
              {pl.descripcion && (
                <div className="text-xs text-muted-foreground">
                  {pl.descripcion}
                </div>
              )}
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
              <Badge
                key={`${node.name}-${idx}`}
                variant={node.breakInheritance ? "destructive" : "outline"}
                className="text-[10px]"
              >
                {node.breakInheritance && <Lock className="mr-1 size-2.5" />}
                {node.name}
              </Badge>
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
          const pl = row.original;
          return (
            <div className="inline-flex items-center gap-1">
              <ActionIconButton
                label="Editar plantilla"
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setFormError(null);
                  setEditing(pl);
                  setFormOpen(true);
                }}
              />
              <ActionIconButton
                label="Eliminar plantilla"
                icon={<Trash2 className="size-4" />}
                destructive
                onClick={() => setDeleting(pl)}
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
        title="Plantillas de Carpetas y ACL"
        description="Aplica estas estructuras predefinidas desde Repositorio → Carpetas y Permisos."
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
              Nueva plantilla
            </Button>
          </div>
        }
        isLoading={plantillasQuery.isLoading}
        errorMessage={
          plantillasQuery.isError
            ? getApiErrorMessage(plantillasQuery.error)
            : null
        }
      >
        <DataTable
          columns={columns}
          data={items}
          getRowId={(pl) => pl.id}
          searchable
          searchPlaceholder="Buscar plantilla o subcarpeta..."
          emptyState={
            <EmptyState
              icon={<FolderKanban className="size-10" />}
              title="No hay plantillas creadas"
              description="Crea plantillas reutilizables de subcarpetas y herencia ACL para aplicarlas en un clic."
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
        <DialogContent className="w-[95vw] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar plantilla de carpetas" : "Nueva plantilla"}
            </DialogTitle>
            <DialogDescription>
              Define las subcarpetas que se crearán automáticamente en Alfresco
              al aplicar esta plantilla.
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
                        setActionSuccess("Plantilla actualizada.");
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
                        setActionSuccess("Plantilla creada.");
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
          deleteMutation.mutate(deleting.id, {
            onSuccess: () => {
              setActionSuccess(`Plantilla "${deleting.nombre}" eliminada.`);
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
