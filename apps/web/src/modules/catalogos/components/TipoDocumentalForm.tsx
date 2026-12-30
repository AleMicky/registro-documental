import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type TipoDocumentalFormValues,
  tipoDocumentalFormSchema,
} from "@/modules/catalogos/schemas/tipos-documentales.schema";
import type { CatTipoDocumental } from "@/modules/catalogos/types/tipos-documentales.types";
import {
  FormSection,
  SwitchCard,
} from "@/modules/catalogos/components/CatalogosUi";
import {
  CURRENT_YEAR,
  DisposicionBadge,
} from "@/modules/catalogos/components/tipo-documental-form/DisposicionBadge";

export { DisposicionBadge } from "@/modules/catalogos/components/tipo-documental-form/DisposicionBadge";

export function TipoDocumentalForm({
  tipo,
  isSubmitting,
  errorMessage,
  inDialog = true,
  onCancel,
  onSubmit,
}: {
  tipo: CatTipoDocumental | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  inDialog?: boolean;
  onCancel?: () => void;
  onSubmit: (values: TipoDocumentalFormValues) => void;
}) {
  const isEditing = Boolean(tipo);
  const form = useForm<TipoDocumentalFormValues>({
    resolver: zodResolver(tipoDocumentalFormSchema),
    defaultValues: {
      codigo: tipo?.codigo ?? "",
      nombre: tipo?.nombre ?? "",
      prefijoCodigo: tipo?.prefijoCodigo ?? "",
      descripcion: tipo?.descripcion ?? "",
      sinonimos: tipo?.sinonimos ?? "",
      plazoRetencionAnios:
        tipo?.plazoRetencionAnios !== null &&
        tipo?.plazoRetencionAnios !== undefined
          ? String(tipo.plazoRetencionAnios)
          : "",
      disposicionFinal: tipo?.disposicionFinal ?? "NONE",
      activo: tipo?.activo ?? true,
    },
  });

  const watchedPrefijo = useWatch({
    control: form.control,
    name: "prefijoCodigo",
  });
  const watchedPlazo = useWatch({
    control: form.control,
    name: "plazoRetencionAnios",
  });
  const watchedDisposicion = useWatch({
    control: form.control,
    name: "disposicionFinal",
  });

  const sampleCode = watchedPrefijo?.trim()
    ? `${watchedPrefijo.trim().toUpperCase()}-${CURRENT_YEAR}-0001`
    : null;

  const footerButtons = (
    <>
      {onCancel && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
      )}
      <Button type="submit" size="sm" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
        {isEditing ? "Guardar cambios" : "Crear tipo"}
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

      <FormSection title="Identificación y prefijo base">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Código"
            htmlFor="tipo-codigo"
            required
            error={form.formState.errors.codigo?.message}
          >
            <Input
              id="tipo-codigo"
              placeholder="CONTRATO"
              className="h-9 font-mono text-xs uppercase"
              disabled={isEditing || isSubmitting}
              {...form.register("codigo")}
            />
          </FormField>

          <FormField
            label="Prefijo base"
            htmlFor="tipo-prefijo"
            hint={sampleCode ? `Fallback: ${sampleCode}` : "Ej. CON"}
            error={form.formState.errors.prefijoCodigo?.message}
          >
            <Input
              id="tipo-prefijo"
              placeholder="CON"
              className="h-9 font-mono text-xs uppercase"
              disabled={isSubmitting}
              {...form.register("prefijoCodigo")}
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField
              label="Nombre del tipo documental"
              htmlFor="tipo-nombre"
              required
              error={form.formState.errors.nombre?.message}
            >
              <Input
                id="tipo-nombre"
                placeholder="Contrato"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("nombre")}
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Descripción"
              htmlFor="tipo-desc"
              error={form.formState.errors.descripcion?.message}
            >
              <Input
                id="tipo-desc"
                placeholder="Alcance de este tipo documental"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("descripcion")}
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Sinónimos"
              htmlFor="tipo-sinonimos"
              hint="Otros nombres separados por comas. El buscador los reconoce."
              error={form.formState.errors.sinonimos?.message}
            >
              <Input
                id="tipo-sinonimos"
                placeholder="Ej. convenio, acuerdo"
                className="h-9"
                disabled={isSubmitting}
                {...form.register("sinonimos")}
              />
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title="Política de retención">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Plazo (años)"
            htmlFor="tipo-retencion"
            hint="Vacío si no aplica vencimiento"
            error={form.formState.errors.plazoRetencionAnios?.message}
          >
            <Input
              id="tipo-retencion"
              type="number"
              min={1}
              max={100}
              placeholder="Ej. 10"
              className="h-9"
              disabled={isSubmitting}
              {...form.register("plazoRetencionAnios")}
            />
          </FormField>

          <FormField
            label="Disposición final"
            error={form.formState.errors.disposicionFinal?.message}
          >
            <Controller
              control={form.control}
              name="disposicionFinal"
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
                    <SelectItem value="NONE">Sin definir</SelectItem>
                    <SelectItem value="CONSERVAR">
                      Conservar permanentemente
                    </SelectItem>
                    <SelectItem value="ARCHIVAR">
                      Transferir a archivo histórico
                    </SelectItem>
                    <SelectItem value="ELIMINAR">
                      Eliminar al vencimiento
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>

        {(watchedPlazo || watchedDisposicion !== "NONE") && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/35 px-2.5 py-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5 text-primary" />
              {watchedPlazo
                ? `Vigencia de ${watchedPlazo} año(s)`
                : "Sin plazo fijo"}
            </span>
            <DisposicionBadge
              disposicion={
                watchedDisposicion === "NONE" ? null : watchedDisposicion
              }
            />
          </div>
        )}

        <Controller
          control={form.control}
          name="activo"
          render={({ field }) => (
            <SwitchCard
              id={`tipo-activo-${tipo?.id ?? "new"}`}
              title="Tipo documental activo"
              description="Visible en formularios y búsqueda."
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={isSubmitting}
            />
          )}
        />
      </FormSection>

      {inDialog ? (
        <DialogFooter>{footerButtons}</DialogFooter>
      ) : (
        <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-3">
          {footerButtons}
        </div>
      )}
    </form>
  );
}
