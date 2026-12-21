import { zodResolver } from "@hookform/resolvers/zod";
import { FileType, Globe, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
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
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  useCreateMetadatoCampoMutation,
  useUpdateMetadatoCampoMutation,
} from "../hooks/useMetadatos";
import {
  type MetadatoCampoFormValues,
  metadatoCampoFormSchema,
} from "../schemas/metadatos.schema";
import {
  type CatMetadatoCampo,
  METADATO_TIPO_DATO_LABELS,
  METADATO_TIPOS_DATO,
} from "../types/metadatos.types";
import type { CatTipoDocumental } from "../types/tipos-documentales.types";
import { FormSection, SwitchCard } from "./CatalogosUi";

const GLOBAL_METADATO_SCOPE = "__GLOBAL__";

export type LockedMetadatoScope =
  | { mode: "global" }
  | { mode: "tipo"; tipo: CatTipoDocumental };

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

function parseMetadatoOpciones(raw: string): string[] {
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
  lockedScope,
  tipos,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  campo: CatMetadatoCampo | null;
  lockedScope?: LockedMetadatoScope;
  tipos: CatTipoDocumental[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: MetadatoCampoFormValues) => void;
}) {
  const isEditing = Boolean(campo);
  const [claveTouched, setClaveTouched] = useState(isEditing);

  const initialScopeValue =
    lockedScope?.mode === "global"
      ? GLOBAL_METADATO_SCOPE
      : lockedScope?.mode === "tipo"
        ? lockedScope.tipo.id
        : (campo?.tipoDocumentalId ?? GLOBAL_METADATO_SCOPE);

  const form = useForm<MetadatoCampoFormValues>({
    resolver: zodResolver(metadatoCampoFormSchema),
    defaultValues: {
      tipoDocumentalId: initialScopeValue,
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
      tipoDato === "SELECCION"
        ? parseMetadatoOpciones(watchedOpcionesTexto ?? "")
        : [],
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

      {lockedScope && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/30 px-3 py-2 text-xs">
          <span className="text-muted-foreground">Ámbito del metadato</span>
          {lockedScope.mode === "global" ? (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-primary/30 bg-primary/8 px-2 text-[11px] font-medium text-primary"
            >
              <Globe className="size-3" />
              Global (todos los documentos)
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="h-5 gap-1 border-sky-500/30 bg-sky-500/10 px-2 text-[11px] font-medium text-sky-700 dark:text-sky-400"
            >
              <FileType className="size-3" />
              {lockedScope.tipo.nombre} ({lockedScope.tipo.codigo})
            </Badge>
          )}
        </div>
      )}

      <FormSection title="Definición del campo">
        <div className="grid gap-3 sm:grid-cols-2">
          {!lockedScope && (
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
                      <SelectItem value={GLOBAL_METADATO_SCOPE}>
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
          )}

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

          <div className={lockedScope ? "sm:col-span-2" : undefined}>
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
          </div>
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

interface MetadatoCampoFormDialogProps {
  open: boolean;
  campo: CatMetadatoCampo | null;
  lockedScope?: LockedMetadatoScope;
  tipos?: CatTipoDocumental[];
  onClose: () => void;
}

export function MetadatoCampoFormDialog({
  open,
  campo,
  lockedScope,
  tipos = [],
  onClose,
}: MetadatoCampoFormDialogProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const createMutation = useCreateMetadatoCampoMutation();
  const updateMutation = useUpdateMetadatoCampoMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleClose = () => {
    if (!isSubmitting) {
      setFormError(null);
      onClose();
    }
  };

  const handleSubmit = (values: MetadatoCampoFormValues) => {
    setFormError(null);
    const tipoDocumentalId =
      lockedScope?.mode === "global"
        ? null
        : lockedScope?.mode === "tipo"
          ? lockedScope.tipo.id
          : values.tipoDocumentalId === GLOBAL_METADATO_SCOPE
            ? null
            : values.tipoDocumentalId;

    const opciones =
      values.tipoDato === "SELECCION"
        ? parseMetadatoOpciones(values.opcionesTexto)
        : [];
    const orden = values.orden ? Number(values.orden) : 0;

    if (campo) {
      updateMutation.mutate(
        {
          id: campo.id,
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
            setFormError(null);
            onClose();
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
            setFormError(null);
            onClose();
            toast.success("Metadato creado", values.etiqueta);
          },
          onError: (err) => setFormError(getApiErrorMessage(err)),
        },
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {campo
              ? `Editar metadato: ${campo.etiqueta}`
              : lockedScope?.mode === "global"
                ? "Nuevo metadato global"
                : lockedScope?.mode === "tipo"
                  ? `Nuevo metadato para ${lockedScope.tipo.nombre}`
                  : "Nuevo campo de metadato"}
          </DialogTitle>
          <DialogDescription>
            Los campos activos aparecerán automáticamente en formularios y
            filtros de búsqueda.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <MetadatoCampoFormBody
            key={`${campo?.id ?? "new"}-${lockedScope?.mode ?? "free"}-${lockedScope?.mode === "tipo" ? lockedScope.tipo.id : ""}`}
            campo={campo}
            lockedScope={lockedScope}
            tipos={tipos}
            isSubmitting={isSubmitting}
            errorMessage={formError}
            onClose={handleClose}
            onSubmit={handleSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
