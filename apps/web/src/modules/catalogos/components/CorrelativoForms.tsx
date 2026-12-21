import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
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
import { useAjustarContadorCorrelativoMutation } from "../hooks/useCorrelativos";
import {
  type AjustarContadorFormValues,
  ajustarContadorFormSchema,
  type CorrelativoSerieFormValues,
  correlativoSerieFormSchema,
} from "../schemas/correlativos.schema";
import type {
  CatCorrelativoSerie,
  CorrelativoEntidad,
} from "../types/correlativos.types";
import type { CatTipoDocumental } from "../types/tipos-documentales.types";
import { FormSection, SwitchCard } from "./CatalogosUi";

const ANY_TIPO_VALUE = "__ANY__";
const CURRENT_YEAR = new Date().getFullYear();

const FORMAT_TOKENS: Array<{ token: string; hint: string }> = [
  { token: "{PREFIJO}", hint: "Prefijo configurado" },
  { token: "{ANIO}", hint: "Año (4 dígitos)" },
  { token: "{MES}", hint: "Mes (01-12)" },
  { token: "{SEQ:4}", hint: "Secuencia 4 dígitos" },
];

const FORMAT_PRESETS: Array<{ label: string; format: string }> = [
  { label: "Estándar anual", format: "{PREFIJO}-{ANIO}-{SEQ:4}" },
  { label: "Mensual", format: "{PREFIJO}-{ANIO}{MES}-{SEQ:4}" },
  { label: "Continuo", format: "{PREFIJO}-{SEQ:5}" },
];

function renderLocalCorrelativoPreview(
  formato: string,
  prefijo: string,
  seq: number,
): string {
  const now = new Date();
  const mes = String(now.getMonth() + 1).padStart(2, "0");
  return formato
    .replace(/\{PREFIJO\}/g, (prefijo || "DOC").trim().toUpperCase())
    .replace(/\{SIGLA\}/g, "")
    .replace(/\{ANIO\}/g, String(now.getFullYear()))
    .replace(/\{MES\}/g, mes)
    .replace(/\{SEQ(?::([2-8]))?\}/g, (_m, d?: string) =>
      String(seq).padStart(d ? Number(d) : 4, "0"),
    )
    .replace(/-{2,}/g, "-")
    .replace(/\/{2,}/g, "/")
    .replace(/^-+|-+$/g, "")
    .replace(/^\/+|\/+$/g, "");
}

interface CorrelativoSerieFormProps {
  serie: CatCorrelativoSerie | null;
  lockedEntidad?: CorrelativoEntidad;
  lockedTipo?: CatTipoDocumental | null;
  defaultNombre?: string;
  defaultPrefijo?: string;
  tipos?: CatTipoDocumental[];
  isSubmitting: boolean;
  errorMessage: string | null;
  inDialog?: boolean;
  cancelLabel?: string;
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit: (values: CorrelativoSerieFormValues) => void;
}

export function CorrelativoSerieForm({
  serie,
  lockedEntidad,
  lockedTipo,
  defaultNombre,
  defaultPrefijo,
  tipos = [],
  isSubmitting,
  errorMessage,
  inDialog = false,
  cancelLabel = "Cancelar",
  submitLabel,
  onCancel,
  onSubmit,
}: CorrelativoSerieFormProps) {
  const isEditing = Boolean(serie);
  const isScopeLocked = lockedEntidad !== undefined || lockedTipo !== undefined;

  const initialEntidad: CorrelativoEntidad =
    lockedEntidad ?? serie?.entidad ?? "DOCUMENTO";

  const initialTipoId =
    lockedTipo !== undefined
      ? (lockedTipo?.id ?? ANY_TIPO_VALUE)
      : (serie?.tipoDocumentalId ?? ANY_TIPO_VALUE);

  const form = useForm<CorrelativoSerieFormValues>({
    resolver: zodResolver(correlativoSerieFormSchema),
    defaultValues: {
      nombre: serie?.nombre ?? defaultNombre ?? "",
      entidad: initialEntidad,
      tipoDocumentalId: initialTipoId,
      prefijo: serie?.prefijo ?? defaultPrefijo ?? "",
      formato: serie?.formato ?? "{PREFIJO}-{ANIO}-{SEQ:4}",
      reinicio: serie?.reinicio ?? "ANUAL",
      numeroInicial: String(serie?.numeroInicial ?? 1),
      autoAsignar: serie?.autoAsignar ?? true,
      permitirManual: serie?.permitirManual ?? true,
      activo: serie?.activo ?? true,
    },
  });

  const watchedEntidad = useWatch({ control: form.control, name: "entidad" });
  const watchedFormato = useWatch({ control: form.control, name: "formato" });
  const watchedPrefijo = useWatch({ control: form.control, name: "prefijo" });
  const watchedNumInicial = useWatch({
    control: form.control,
    name: "numeroInicial",
  });

  const previewSeq = serie
    ? serie.proximoNumero
    : Number(watchedNumInicial) || 1;
  const livePreview = renderLocalCorrelativoPreview(
    watchedFormato || "{PREFIJO}-{ANIO}-{SEQ:4}",
    watchedPrefijo || "DOC",
    previewSeq,
  );

  const appendToken = (token: string) => {
    const current = form.getValues("formato").trim();
    const next = current ? `${current}-${token}` : token;
    form.setValue("formato", next, { shouldValidate: true });
  };

  const resolvedSubmitLabel =
    submitLabel ?? (isEditing ? "Guardar cambios" : "Crear serie");

  const footerContent = (
    <>
      {onCancel && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          {cancelLabel}
        </Button>
      )}
      <Button type="submit" size="sm" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
        {resolvedSubmitLabel}
      </Button>
    </>
  );

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <FormSection title={isScopeLocked ? "Identificación" : "Identificación y ámbito"}>
        <div className={isScopeLocked ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
          <FormField
            label="Nombre de la serie"
            htmlFor="corr-nombre"
            required
            error={form.formState.errors.nombre?.message}
          >
            <Input
              id="corr-nombre"
              placeholder="Ej. Correlativo Contratos"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("nombre")}
            />
          </FormField>

          {!isScopeLocked && (
            <>
              <FormField
                label="Entidad"
                required
                error={form.formState.errors.entidad?.message}
              >
                <Controller
                  control={form.control}
                  name="entidad"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isEditing || isSubmitting}
                    >
                      <SelectTrigger className="h-9 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DOCUMENTO">Documento</SelectItem>
                        <SelectItem value="EXPEDIENTE">Expediente</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              {watchedEntidad === "DOCUMENTO" && (
                <div className="sm:col-span-2">
                  <FormField label="Tipo documental">
                    <Controller
                      control={form.control}
                      name="tipoDocumentalId"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={(val) => {
                            field.onChange(val);
                            if (!isEditing && !form.getValues("prefijo").trim()) {
                              const found = tipos.find((t) => t.id === val);
                              if (found) {
                                form.setValue(
                                  "prefijo",
                                  found.prefijoCodigo ||
                                    found.codigo.slice(0, 4),
                                );
                              }
                            }
                          }}
                          disabled={isSubmitting}
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={ANY_TIPO_VALUE}>
                              Todos los tipos (genérica)
                            </SelectItem>
                            {tipos.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.nombre} ({t.codigo})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FormField>
                </div>
              )}
            </>
          )}
        </div>
      </FormSection>

      <FormSection title="Formato y secuencia">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField
            label="Prefijo"
            htmlFor="corr-prefijo"
            required
            error={form.formState.errors.prefijo?.message}
          >
            <Input
              id="corr-prefijo"
              placeholder="RES"
              className="h-9 font-mono text-xs uppercase"
              disabled={isSubmitting}
              {...form.register("prefijo")}
            />
          </FormField>

          <FormField
            label="Reinicio"
            error={form.formState.errors.reinicio?.message}
          >
            <Controller
              control={form.control}
              name="reinicio"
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
                    <SelectItem value="ANUAL">Anual (por gestión)</SelectItem>
                    <SelectItem value="CONTINUO">Continuo</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField
            label="N° inicial"
            htmlFor="corr-inicial"
            error={form.formState.errors.numeroInicial?.message}
          >
            <Input
              id="corr-inicial"
              type="number"
              min={1}
              max={9999999}
              className="h-9"
              disabled={isSubmitting}
              {...form.register("numeroInicial")}
            />
          </FormField>
        </div>

        <div className="space-y-2 rounded-lg border border-border/80 bg-muted/20 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Sparkles className="size-3 text-primary" />
              Vista previa
            </span>
            <Badge
              variant="secondary"
              className="h-5 border border-primary/20 bg-background px-2 font-mono text-[11px] font-semibold text-foreground"
            >
              {livePreview || "—"}
            </Badge>
          </div>

          <FormField
            label="Plantilla de formato"
            htmlFor="corr-formato"
            required
            error={form.formState.errors.formato?.message}
          >
            <Input
              id="corr-formato"
              placeholder="{PREFIJO}-{ANIO}-{SEQ:4}"
              className="h-8 bg-background font-mono text-xs"
              disabled={isSubmitting}
              {...form.register("formato")}
            />
          </FormField>

          <div className="flex flex-wrap items-center gap-1">
            {FORMAT_TOKENS.map(({ token, hint }) => (
              <Button
                key={token}
                type="button"
                size="sm"
                variant="outline"
                title={hint}
                className="h-6 bg-background px-1.5 font-mono text-[10px]"
                onClick={() => appendToken(token)}
                disabled={isSubmitting}
              >
                {token}
              </Button>
            ))}
            <span className="mx-1 text-border">|</span>
            {FORMAT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  form.setValue("formato", preset.format, {
                    shouldValidate: true,
                  })
                }
                className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </FormSection>

      <FormSection title="Reglas">
        <div className="grid gap-2 sm:grid-cols-3">
          <Controller
            control={form.control}
            name="autoAsignar"
            render={({ field }) => (
              <SwitchCard
                id={`corr-auto-${serie?.id ?? "new"}`}
                title="Auto-asignar"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            control={form.control}
            name="permitirManual"
            render={({ field }) => (
              <SwitchCard
                id={`corr-manual-${serie?.id ?? "new"}`}
                title="Permite manual"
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
                id={`corr-activo-${serie?.id ?? "new"}`}
                title="Serie activa"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
      </FormSection>

      {inDialog ? (
        <DialogFooter>{footerContent}</DialogFooter>
      ) : (
        <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-3">
          {footerContent}
        </div>
      )}
    </form>
  );
}

function AjustarContadorFormBody({
  serie,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  serie: CatCorrelativoSerie;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: AjustarContadorFormValues) => void;
}) {
  const form = useForm<AjustarContadorFormValues>({
    resolver: zodResolver(ajustarContadorFormSchema),
    defaultValues: {
      ultimoNumero: String(serie.ultimoNumero),
      periodo:
        serie.reinicio === "ANUAL"
          ? String(serie.periodoActual || CURRENT_YEAR)
          : "",
    },
  });

  const watchedUltimo = useWatch({
    control: form.control,
    name: "ultimoNumero",
  });
  const parsedUltimo = Number(watchedUltimo || 0);
  const nextSeq = parsedUltimo + 1;
  const preview = renderLocalCorrelativoPreview(
    serie.formato,
    serie.prefijo,
    nextSeq,
  );
  const isLowering =
    !Number.isNaN(parsedUltimo) && parsedUltimo < serie.ultimoNumero;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-3.5"
      noValidate
    >
      {errorMessage && <ErrorAlert message={errorMessage} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          label="Último número emitido"
          htmlFor="adj-ultimo"
          required
          error={form.formState.errors.ultimoNumero?.message}
        >
          <Input
            id="adj-ultimo"
            type="number"
            min={0}
            max={9999999}
            className="h-9"
            disabled={isSubmitting}
            {...form.register("ultimoNumero")}
          />
        </FormField>

        {serie.reinicio === "ANUAL" && (
          <FormField
            label="Gestión / Año"
            htmlFor="adj-periodo"
            error={form.formState.errors.periodo?.message}
          >
            <Input
              id="adj-periodo"
              type="number"
              min={2000}
              max={2100}
              className="h-9"
              disabled={isSubmitting}
              {...form.register("periodo")}
            />
          </FormField>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/30 px-3 py-2 text-xs">
        <code className="font-mono text-muted-foreground">
          {serie.proximoCodigo}
        </code>
        <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
        <Badge
          variant="secondary"
          className="border border-primary/20 bg-background font-mono text-xs font-semibold"
        >
          {preview}
        </Badge>
      </div>

      {isLowering && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Valor menor al último emitido ({serie.ultimoNumero}). Verifica que
            no genere códigos duplicados.
          </span>
        </div>
      )}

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
          Aplicar ajuste
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AjustarContadorDialog({
  serie,
  onClose,
}: {
  serie: CatCorrelativoSerie | null;
  onClose: () => void;
}) {
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const adjustMutation = useAjustarContadorCorrelativoMutation();

  const handleClose = () => {
    if (!adjustMutation.isPending) {
      setAdjustError(null);
      onClose();
    }
  };

  const handleAdjust = (values: AjustarContadorFormValues) => {
    if (!serie) return;
    setAdjustError(null);
    const targetName = serie.nombre;
    adjustMutation.mutate(
      {
        id: serie.id,
        payload: {
          ultimoNumero: Number(values.ultimoNumero),
          periodo: values.periodo ? Number(values.periodo) : undefined,
        },
      },
      {
        onSuccess: () => {
          setAdjustError(null);
          onClose();
          toast.success(
            "Contador ajustado",
            `${targetName} → ${values.ultimoNumero}`,
          );
        },
        onError: (err) => setAdjustError(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <Dialog
      open={Boolean(serie)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent className="w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar contador</DialogTitle>
          <DialogDescription>
            {serie
              ? `Define el último número emitido para "${serie.nombre}".`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {serie && (
          <AjustarContadorFormBody
            key={`adj-${serie.id}-${serie.ultimoNumero}`}
            serie={serie}
            isSubmitting={adjustMutation.isPending}
            errorMessage={adjustError}
            onClose={handleClose}
            onSubmit={handleAdjust}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
