import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlignLeft,
  Calendar,
  DollarSign,
  Globe,
  Hash,
  List,
  Loader2,
  Pencil,
  Plus,
  Power,
  SlidersHorizontal,
  ToggleLeft,
  Trash2,
  Type,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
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
  type MetadatoTipoDato,
} from "../types/catalogos.types";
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

const GLOBAL_VALUE = "__GLOBAL__";
const FILTER_ALL = "__ALL__";

const TIPO_DATO_ICONS: Record<MetadatoTipoDato, typeof Type> = {
  TEXTO: Type,
  TEXTAREA: AlignLeft,
  NUMERO: Hash,
  MONEDA: DollarSign,
  FECHA: Calendar,
  BOOLEANO: ToggleLeft,
  SELECCION: List,
};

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
  const watchedOpcionesTexto = useWatch({
    control: form.control,
    name: "opcionesTexto",
  });
  const parsedOpciones = useMemo(
    () =>
      tipoDato === "SELECCION" ? parseOpciones(watchedOpcionesTexto ?? "") : [],
    [tipoDato, watchedOpcionesTexto],
  );

  const etiquetaRegister = form.register("etiqueta");
  const claveRegister = form.register("clave");

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title="Definición del campo">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Ámbito"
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
                  <SelectTrigger className="h-9 w-full">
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
                  <SelectTrigger className="h-9 w-full">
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
              className="h-9"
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
              className="h-9 font-mono text-xs"
              disabled={isEditing || isSubmitting}
              {...claveRegister}
              onChange={(e) => {
                setClaveTouched(true);
                claveRegister.onChange(e);
              }}
            />
          </FormField>

          <FormField
            label="Ayuda / Placeholder"
            htmlFor="meta-desc"
            error={form.formState.errors.descripcion?.message}
          >
            <Input
              id="meta-desc"
              placeholder="Texto guía opcional"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("descripcion")}
            />
          </FormField>

          <FormField
            label="Orden"
            htmlFor="meta-orden"
            error={form.formState.errors.orden?.message}
          >
            <Input
              id="meta-orden"
              type="number"
              min={0}
              max={9999}
              className="h-9"
              disabled={isSubmitting}
              {...form.register("orden")}
            />
          </FormField>
        </div>

        {tipoDato === "SELECCION" && (
          <div className="space-y-2">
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
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-xs shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                {...form.register("opcionesTexto")}
              />
            </FormField>

            {parsedOpciones.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 rounded-md border border-border/70 bg-muted/25 p-2">
                <span className="mr-1 text-[10px] font-medium text-muted-foreground">
                  {parsedOpciones.length} op.:
                </span>
                {parsedOpciones.map((opt) => (
                  <Badge
                    key={opt}
                    variant="secondary"
                    className="h-5 px-1.5 text-[10px] font-normal"
                  >
                    {opt}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </FormSection>

      <FormSection title="Reglas y visibilidad">
        <div className="grid gap-2 sm:grid-cols-2">
          <Controller
            control={form.control}
            name="obligatorio"
            render={({ field }) => (
              <SwitchCard
                id="meta-obligatorio"
                title="Obligatorio"
                description="Requerido al subir o editar."
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            control={form.control}
            name="filtrable"
            render={({ field }) => (
              <SwitchCard
                id="meta-filtrable"
                title="Filtrable en búsqueda"
                description="Disponible en búsqueda avanzada."
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            control={form.control}
            name="visibleEnTabla"
            render={({ field }) => (
              <SwitchCard
                id="meta-tabla"
                title="Visible en tabla"
                description="Se muestra en listados."
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            control={form.control}
            name="activo"
            render={({ field }) => (
              <SwitchCard
                id="meta-activo"
                title="Metadato activo"
                description="Habilitado para captura."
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
          {isEditing ? "Guardar cambios" : "Crear metadato"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MetadatosTab() {
  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState<string>(FILTER_ALL);
  const [statusFilter, setStatusFilter] = useState<ActiveStatusFilter>("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CatMetadatoCampo | null>(null);
  const [deleting, setDeleting] = useState<CatMetadatoCampo | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const tiposQuery = useTiposDocumentalesQuery(false);
  const camposQuery = useMetadatosCamposQuery();

  const createMutation = useCreateMetadatoCampoMutation();
  const updateMutation = useUpdateMetadatoCampoMutation();
  const deleteMutation = useDeleteMetadatoCampoMutation();

  const tipos = useMemo(() => tiposQuery.data ?? [], [tiposQuery.data]);
  const allCampos = useMemo(() => camposQuery.data ?? [], [camposQuery.data]);

  const scopedCampos = useMemo(() => {
    return allCampos.filter((campo) => {
      if (scopeFilter === FILTER_ALL) return true;
      if (scopeFilter === GLOBAL_VALUE) return campo.tipoDocumentalId === null;
      return campo.tipoDocumentalId === scopeFilter;
    });
  }, [allCampos, scopeFilter]);

  const activeCount = useMemo(
    () => scopedCampos.filter((c) => c.activo).length,
    [scopedCampos],
  );
  const inactiveCount = scopedCampos.length - activeCount;

  const filteredCampos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedCampos.filter((campo) => {
      if (statusFilter === "ACTIVE" && !campo.activo) return false;
      if (statusFilter === "INACTIVE" && campo.activo) return false;
      if (!q) return true;
      return (
        campo.etiqueta.toLowerCase().includes(q) ||
        campo.clave.toLowerCase().includes(q) ||
        (campo.tipoDocumental?.nombre ?? "global").toLowerCase().includes(q) ||
        (campo.descripcion ?? "").toLowerCase().includes(q)
      );
    });
  }, [scopedCampos, search, statusFilter]);

  const handleOpenCreate = useCallback(() => {
    setEditing(null);
    setFormError(null);
    setDialogOpen(true);
  }, []);

  const handleOpenEdit = useCallback((campo: CatMetadatoCampo) => {
    setEditing(campo);
    setFormError(null);
    setDialogOpen(true);
  }, []);

  const handleToggleActive = useCallback(
    (campo: CatMetadatoCampo) => {
      setTogglingId(campo.id);
      const nextActive = !campo.activo;
      updateMutation.mutate(
        { id: campo.id, payload: { activo: nextActive } },
        {
          onSuccess: () => {
            toast.success(
              nextActive ? "Metadato activado" : "Metadato desactivado",
              campo.etiqueta,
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
          onSuccess: () => {
            setDialogOpen(false);
            toast.success("Metadato actualizado", values.etiqueta);
          },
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
          onSuccess: () => {
            setDialogOpen(false);
            toast.success("Metadato creado", values.etiqueta);
          },
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    }
  };

  const handleDelete = () => {
    if (!deleting) return;
    const targetLabel = deleting.etiqueta;
    deleteMutation.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Metadato eliminado", targetLabel);
        setDeleting(null);
      },
      onError: (err) => {
        toast.error("Error al eliminar metadato", getApiErrorMessage(err));
        setDeleting(null);
      },
    });
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const columns = useMemo<DataTableColumnDef<CatMetadatoCampo>[]>(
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
        id: "campo",
        accessorFn: (campo) => `${campo.etiqueta} ${campo.clave}`,
        meta: {
          label: "Campo",
          cellClassName: "whitespace-normal break-words",
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Campo" />
        ),
        cell: ({ row }) => {
          const campo = row.original;
          const Icon = TIPO_DATO_ICONS[campo.tipoDato];
          return (
            <div className="flex items-center gap-2">
              <div
                className={
                  campo.activo
                    ? "flex size-6 shrink-0 items-center justify-center rounded bg-violet-500/12 text-violet-600 dark:text-violet-400"
                    : "flex size-6 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground"
                }
              >
                <Icon className="size-3" />
              </div>
              <div className="min-w-0">
                <span className="font-medium text-foreground">
                  {campo.etiqueta}
                </span>
                <code className="ml-1.5 rounded bg-muted/70 px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
                  {campo.clave}
                </code>
              </div>
            </div>
          );
        },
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
            <Badge
              variant="outline"
              className="h-5 border-primary/25 bg-primary/8 px-1.5 text-[10px] font-medium text-primary"
            >
              {campo.tipoDocumental.nombre}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="h-5 gap-1 px-1.5 text-[10px] font-medium"
            >
              <Globe className="size-2.5 text-muted-foreground" />
              Global
            </Badge>
          );
        },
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
            <div className="flex items-center gap-1.5">
              <span>{METADATO_TIPO_DATO_LABELS[campo.tipoDato]}</span>
              {campo.tipoDato === "SELECCION" && campo.opciones.length > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex cursor-help items-center rounded bg-muted px-1 py-0.2 text-[10px] font-medium text-muted-foreground hover:text-foreground"
                    >
                      {campo.opciones.length} op.
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-[11px]">{campo.opciones.join(" · ")}</p>
                  </TooltipContent>
                </Tooltip>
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
          if (!campo.obligatorio && !campo.filtrable && !campo.visibleEnTabla) {
            return <span className="text-muted-foreground/50">—</span>;
          }
          return (
            <div className="flex flex-wrap gap-1">
              {campo.obligatorio && (
                <Badge
                  variant="outline"
                  className="h-4.5 border-destructive/30 bg-destructive/10 px-1.5 text-[10px] font-medium text-destructive"
                >
                  Req.
                </Badge>
              )}
              {campo.filtrable && (
                <Badge
                  variant="outline"
                  className="h-4.5 border-sky-500/30 bg-sky-500/10 px-1.5 text-[10px] font-medium text-sky-700 dark:text-sky-400"
                >
                  Filtro
                </Badge>
              )}
              {campo.visibleEnTabla && (
                <Badge
                  variant="secondary"
                  className="h-4.5 px-1.5 text-[10px] font-medium"
                >
                  Tabla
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
        cell: ({ row }) => <CatalogStatusBadge active={row.original.activo} />,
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
          const isToggling = togglingId === campo.id;
          return (
            <div className="flex items-center justify-end gap-0.5 [&_button]:size-7">
              <ActionIconButton
                label={campo.activo ? "Desactivar metadato" : "Activar metadato"}
                icon={<Power className="size-3.5" />}
                loading={isToggling}
                disabled={Boolean(togglingId) && !isToggling}
                onClick={() => handleToggleActive(campo)}
              />
              <ActionIconButton
                label="Editar metadato"
                icon={<Pencil className="size-3.5" />}
                onClick={() => handleOpenEdit(campo)}
              />
              <ActionIconButton
                label="Eliminar metadato"
                icon={<Trash2 className="size-3.5" />}
                destructive
                onClick={() => setDeleting(campo)}
              />
            </div>
          );
        },
      },
    ],
    [handleOpenEdit, handleToggleActive, togglingId],
  );

  const hasFilters =
    search.trim().length > 0 ||
    scopeFilter !== FILTER_ALL ||
    statusFilter !== "ALL";

  return (
    <div className="space-y-3">
      <CompactCatalogCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar etiqueta, clave o ámbito..."
                className={COMPACT_SEARCH_CLASS}
              />
              <Select value={scopeFilter} onValueChange={setScopeFilter}>
                <SelectTrigger className="h-8 w-44 text-xs">
                  <SelectValue placeholder="Ámbito" />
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
              <StatusFilterPills
                value={statusFilter}
                onChange={setStatusFilter}
                totalCount={scopedCampos.length}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
              />
            </div>
            <Button
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={handleOpenCreate}
            >
              <Plus className="size-3.5" />
              Nuevo metadato
            </Button>
          </>
        }
      >
        <DataTable
          columns={columns}
          data={filteredCampos}
          getRowId={(campo) => campo.id}
          isLoading={camposQuery.isLoading}
          errorMessage={
            camposQuery.isError ? getApiErrorMessage(camposQuery.error) : null
          }
          initialSorting={[{ id: "orden", desc: false }]}
          showColumnToggle={false}
          tableClassName={COMPACT_TABLE_CLASS}
          emptyState={
            hasFilters && allCampos.length > 0 ? (
              <EmptyState
                icon={<SlidersHorizontal className="size-6" />}
                title="Sin metadatos coincidentes"
                description="Ajusta la búsqueda, el ámbito o el estado seleccionado."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      setSearch("");
                      setScopeFilter(FILTER_ALL);
                      setStatusFilter("ALL");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<SlidersHorizontal className="size-6" />}
                title="Sin campos de metadatos configurados"
                description="Crea campos personalizados como N° de Contrato, Contratista o Monto."
                action={
                  <Button
                    size="sm"
                    className="h-8 text-xs"
                    onClick={handleOpenCreate}
                  >
                    <Plus className="mr-1.5 size-3.5" />
                    Crear primer metadato
                  </Button>
                }
              />
            )
          }
        />
      </CompactCatalogCard>

      <Dialog
        open={dialogOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isSubmitting) setDialogOpen(false);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? `Editar metadato: ${editing.etiqueta}`
                : "Nuevo campo de metadato"}
            </DialogTitle>
            <DialogDescription>
              Los campos activos aparecerán automáticamente en formularios y
              filtros de búsqueda.
            </DialogDescription>
          </DialogHeader>

          {dialogOpen && (
            <MetadatoCampoFormBody
              key={editing?.id ?? "new-meta"}
              campo={editing}
              tipos={tipos}
              isSubmitting={isSubmitting}
              errorMessage={formError}
              onClose={() => setDialogOpen(false)}
              onSubmit={handleSubmit}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onCancel={() => setDeleting(null)}
        title="Eliminar campo de metadato"
        description={
          deleting
            ? `¿Seguro que deseas eliminar "${deleting.etiqueta}" (${deleting.clave})? Los valores ya guardados se conservarán.`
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
