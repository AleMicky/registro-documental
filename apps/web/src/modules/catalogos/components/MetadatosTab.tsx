import { zodResolver } from "@hookform/resolvers/zod";
import {
  Globe,
  Loader2,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import {
  useCreateMetadatoCampoMutation,
  useDeleteMetadatoCampoMutation,
  useMetadatosCamposQuery,
  useTiposDocumentalesQuery,
  useUpdateMetadatoCampoMutation,
} from "../hooks/useCatalogos";
import {
  type MetadatoCampoFormValues,
  metadatoCampoFormSchema,
} from "../schemas/catalogos.schema";
import {
  type CatMetadatoCampo,
  type CatTipoDocumental,
  METADATO_TIPO_DATO_LABELS,
  METADATO_TIPOS_DATO,
} from "../types/catalogos.types";

const GLOBAL_VALUE = "__GLOBAL__";
const FILTER_ALL = "__ALL__";

function slugifyClave(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[0-9]+/, "")
    .slice(0, 64);
}

function parseOpciones(raw: string): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const part of raw.split(/\r?\n|,/)) {
    const clean = part.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      list.push(clean);
    }
  }
  return list;
}

function MetadatoCampoFormBody({
  campo,
  tipos,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  campo: CatMetadatoCampo | null;
  tipos: CatTipoDocumental[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: MetadatoCampoFormValues) => void;
}) {
  const isEditing = Boolean(campo);
  const [claveTouched, setClaveTouched] = useState(isEditing);

  const form = useForm<MetadatoCampoFormValues>({
    resolver: zodResolver(metadatoCampoFormSchema),
    defaultValues: {
      tipoDocumentalId: campo?.tipoDocumentalId ?? GLOBAL_VALUE,
      clave: campo?.clave ?? "",
      etiqueta: campo?.etiqueta ?? "",
      descripcion: campo?.descripcion ?? "",
      tipoDato: campo?.tipoDato ?? "TEXTO",
      opcionesTexto: (campo?.opciones ?? []).join("\n"),
      obligatorio: campo?.obligatorio ?? false,
      filtrable: campo?.filtrable ?? true,
      visibleEnTabla: campo?.visibleEnTabla ?? false,
      orden: String(campo?.orden ?? 10),
      activo: campo?.activo ?? true,
    },
  });

  const tipoDato = useWatch({ control: form.control, name: "tipoDato" });
  const etiquetaRegister = form.register("etiqueta");
  const claveRegister = form.register("clave");

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Ámbito de aplicación"
          error={form.formState.errors.tipoDocumentalId?.message}
        >
          <Controller
            control={form.control}
            name="tipoDocumentalId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar ámbito" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={GLOBAL_VALUE}>
                    Global (todos los documentos)
                  </SelectItem>
                  {tipos.map((tipo) => (
                    <SelectItem key={tipo.id} value={tipo.id}>
                      {tipo.nombre} ({tipo.codigo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          label="Tipo de dato"
          required
          error={form.formState.errors.tipoDato?.message}
        >
          <Controller
            control={form.control}
            name="tipoDato"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={isSubmitting}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METADATO_TIPOS_DATO.map((t) => (
                    <SelectItem key={t} value={t}>
                      {METADATO_TIPO_DATO_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          label="Etiqueta visible"
          htmlFor="meta-etiqueta"
          required
          error={form.formState.errors.etiqueta?.message}
        >
          <Input
            id="meta-etiqueta"
            placeholder="Ej. N° de Contrato"
            disabled={isSubmitting}
            {...etiquetaRegister}
            onChange={(e) => {
              etiquetaRegister.onChange(e);
              if (!isEditing && !claveTouched) {
                form.setValue("clave", slugifyClave(e.target.value), {
                  shouldValidate: false,
                });
              }
            }}
          />
        </FormField>

        <FormField
          label="Clave interna (snake_case)"
          htmlFor="meta-clave"
          required
          error={form.formState.errors.clave?.message}
        >
          <Input
            id="meta-clave"
            placeholder="Ej. numero_contrato"
            className="font-mono text-xs"
            disabled={isEditing || isSubmitting}
            {...claveRegister}
            onChange={(e) => {
              setClaveTouched(true);
              claveRegister.onChange(e);
            }}
          />
        </FormField>

        <FormField
          label="Ayuda / Placeholder (opcional)"
          htmlFor="meta-desc"
          error={form.formState.errors.descripcion?.message}
        >
          <Input
            id="meta-desc"
            placeholder="Texto guía que verá el usuario"
            disabled={isSubmitting}
            {...form.register("descripcion")}
          />
        </FormField>

        <FormField
          label="Orden de visualización"
          htmlFor="meta-orden"
          error={form.formState.errors.orden?.message}
        >
          <Input
            id="meta-orden"
            type="number"
            min={0}
            max={9999}
            disabled={isSubmitting}
            {...form.register("orden")}
          />
        </FormField>

        {tipoDato === "SELECCION" && (
          <div className="sm:col-span-2">
            <FormField
              label="Opciones permitidas (una por línea o separadas por coma)"
              htmlFor="meta-opciones"
              required
              error={form.formState.errors.opcionesTexto?.message}
            >
              <textarea
                id="meta-opciones"
                rows={3}
                disabled={isSubmitting}
                placeholder={"Directorio\nGerencia General\nGerencia Legal"}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                {...form.register("opcionesTexto")}
              />
            </FormField>
          </div>
        )}

        <div className="grid gap-2.5 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Obligatorio</span>
            <Controller
              control={form.control}
              name="obligatorio"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Filtrable en búsqueda</span>
            <Controller
              control={form.control}
              name="filtrable"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Visible en tabla</span>
            <Controller
              control={form.control}
              name="visibleEnTabla"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <span className="text-xs font-medium">Activo</span>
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
          {isEditing ? "Guardar cambios" : "Crear metadato"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MetadatosTab() {
  const [scopeFilter, setScopeFilter] = useState<string>(FILTER_ALL);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CatMetadatoCampo | null>(null);
  const [deleting, setDeleting] = useState<CatMetadatoCampo | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const tiposQuery = useTiposDocumentalesQuery(false);
  const camposQuery = useMetadatosCamposQuery();

  const createMutation = useCreateMetadatoCampoMutation();
  const updateMutation = useUpdateMetadatoCampoMutation();
  const deleteMutation = useDeleteMetadatoCampoMutation();

  const tipos = tiposQuery.data ?? [];
  const allCampos = camposQuery.data ?? [];

  const filteredCampos = allCampos.filter((campo) => {
    if (scopeFilter === FILTER_ALL) return true;
    if (scopeFilter === GLOBAL_VALUE) return campo.tipoDocumentalId === null;
    return campo.tipoDocumentalId === scopeFilter;
  });

  const handleOpenCreate = () => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (campo: CatMetadatoCampo) => {
    setEditing(campo);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = (values: MetadatoCampoFormValues) => {
    setFormError(null);
    const tipoDocumentalId =
      values.tipoDocumentalId === GLOBAL_VALUE ? null : values.tipoDocumentalId;
    const opciones =
      values.tipoDato === "SELECCION"
        ? parseOpciones(values.opcionesTexto)
        : [];
    const orden = values.orden ? Number(values.orden) : 0;

    if (editing) {
      updateMutation.mutate(
        {
          id: editing.id,
          payload: {
            tipoDocumentalId,
            etiqueta: values.etiqueta,
            descripcion: values.descripcion,
            tipoDato: values.tipoDato,
            opciones,
            obligatorio: values.obligatorio,
            filtrable: values.filtrable,
            visibleEnTabla: values.visibleEnTabla,
            orden,
            activo: values.activo,
          },
        },
        {
          onSuccess: () => setDialogOpen(false),
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    } else {
      createMutation.mutate(
        {
          tipoDocumentalId,
          clave: values.clave.toLowerCase(),
          etiqueta: values.etiqueta,
          descripcion: values.descripcion || undefined,
          tipoDato: values.tipoDato,
          opciones,
          obligatorio: values.obligatorio,
          filtrable: values.filtrable,
          visibleEnTabla: values.visibleEnTabla,
          orden,
          activo: values.activo,
        },
        {
          onSuccess: () => setDialogOpen(false),
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    }
  };

  const handleDelete = () => {
    if (!deleting) return;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => setDeleting(null),
    });
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const columns = useMemo<DataTableColumnDef<CatMetadatoCampo>[]>(
    () => [
      {
        accessorKey: "orden",
        meta: {
          label: "Orden",
          headerClassName: "w-16",
          cellClassName: "font-mono text-xs text-muted-foreground",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Orden" />
        ),
        cell: ({ row }) => row.original.orden,
      },
      {
        id: "ambito",
        accessorFn: (campo) => campo.tipoDocumental?.nombre ?? "Global",
        meta: { label: "Ámbito" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Ámbito" />
        ),
        cell: ({ row }) => {
          const campo = row.original;
          return campo.tipoDocumental ? (
            <Badge variant="secondary" className="text-xs">
              {campo.tipoDocumental.nombre}
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1 text-xs">
              <Globe className="size-3" />
              Global
            </Badge>
          );
        },
      },
      {
        id: "campo",
        accessorFn: (campo) => `${campo.etiqueta} ${campo.clave}`,
        meta: { label: "Campo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Campo" />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.etiqueta}</div>
            <div className="font-mono text-xs text-muted-foreground">
              {row.original.clave}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "tipoDato",
        meta: { label: "Tipo" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Tipo" />
        ),
        cell: ({ row }) => {
          const campo = row.original;
          return (
            <div>
              <div className="text-xs font-medium">
                {METADATO_TIPO_DATO_LABELS[campo.tipoDato]}
              </div>
              {campo.tipoDato === "SELECCION" && campo.opciones.length > 0 && (
                <div className="max-w-48 truncate text-[11px] text-muted-foreground">
                  {campo.opciones.join(", ")}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "reglas",
        accessorFn: (campo) =>
          [
            campo.obligatorio && "Obligatorio",
            campo.filtrable && "Filtrable",
            campo.visibleEnTabla && "En tabla",
          ]
            .filter(Boolean)
            .join(" "),
        meta: { label: "Reglas" },
        header: "Reglas",
        cell: ({ row }) => {
          const campo = row.original;
          return (
            <div className="flex flex-wrap gap-1">
              {campo.obligatorio && (
                <Badge variant="destructive" className="text-[10px]">
                  Obligatorio
                </Badge>
              )}
              {campo.filtrable && (
                <Badge variant="outline" className="text-[10px]">
                  Filtrable
                </Badge>
              )}
              {campo.visibleEnTabla && (
                <Badge variant="secondary" className="text-[10px]">
                  En tabla
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "activo",
        meta: { label: "Estado" },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Estado" />
        ),
        cell: ({ row }) => (
          <Badge variant={row.original.activo ? "default" : "secondary"}>
            {row.original.activo ? "Activo" : "Inactivo"}
          </Badge>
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
          const campo = row.original;
          return (
            <div className="flex justify-end gap-1">
              <ActionIconButton
                label="Editar metadato"
                icon={<Pencil className="size-4" />}
                onClick={() => handleOpenEdit(campo)}
              />
              <ActionIconButton
                label="Eliminar metadato"
                icon={<Trash2 className="size-4" />}
                destructive
                onClick={() => setDeleting(campo)}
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
      {camposQuery.isError && (
        <ErrorAlert message={getApiErrorMessage(camposQuery.error)} />
      )}
      {deleteMutation.isError && (
        <ErrorAlert message={getApiErrorMessage(deleteMutation.error)} />
      )}

      <DataTableCard
        title={`Campos de metadatos (${filteredCampos.length})`}
        description="Define campos adicionales globales o específicos por tipo documental. Se validan y muestran automáticamente al subir, editar o buscar documentos."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={scopeFilter} onValueChange={setScopeFilter}>
              <SelectTrigger className="h-9 w-56">
                <SelectValue placeholder="Filtrar por ámbito" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={FILTER_ALL}>Todos los ámbitos</SelectItem>
                <SelectItem value={GLOBAL_VALUE}>Solo globales</SelectItem>
                {tipos.map((tipo) => (
                  <SelectItem key={tipo.id} value={tipo.id}>
                    {tipo.nombre} ({tipo.codigo})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="mr-1.5 size-4" />
              Nuevo metadato
            </Button>
          </div>
        }
        isLoading={camposQuery.isLoading}
      >
        <DataTable
          columns={columns}
          data={filteredCampos}
          getRowId={(campo) => campo.id}
          searchable
          searchPlaceholder="Buscar por etiqueta, clave o ámbito..."
          emptyState={
            <EmptyState
              icon={<SlidersHorizontal className="size-10" />}
              title="Sin campos de metadatos en este ámbito"
              description="Crea campos personalizados como N° de Contrato, Contratista, Monto o Fecha de vencimiento."
              action={
                <Button size="sm" onClick={handleOpenCreate}>
                  <Plus className="mr-1.5 size-4" />
                  Crear primer metadato
                </Button>
              }
            />
          }
        />
      </DataTableCard>

      <Dialog
        open={dialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSubmitting) setDialogOpen(false);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Editar metadato: ${editing.etiqueta}`
                : "Nuevo campo de metadato"}
            </DialogTitle>
            <DialogDescription>
              Los campos activos aparecerán automáticamente en los formularios
              de documentos y en los filtros de búsqueda.
            </DialogDescription>
          </DialogHeader>

          <MetadatoCampoFormBody
            key={editing?.id ?? "new-meta"}
            campo={editing}
            tipos={tipos}
            isSubmitting={isSubmitting}
            errorMessage={formError}
            onClose={() => setDialogOpen(false)}
            onSubmit={handleSubmit}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        title="Eliminar campo de metadato"
        description={
          deleting
            ? `¿Seguro que deseas eliminar la definición "${deleting.etiqueta}" (${deleting.clave})? Los valores ya guardados en documentos históricos se conservarán.`
            : ""
        }
        confirmLabel="Eliminar"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
