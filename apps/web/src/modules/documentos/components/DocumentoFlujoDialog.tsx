import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Download, Loader2 } from "lucide-react";
import { useEffect } from "react";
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
import {
  useEjecutarTransicionMutation,
  useHistorialFlujoQuery,
  useRevisionesDocumentoQuery,
  useTransicionesDocumentoQuery,
} from "../hooks/useFlujoDocumento";
import {
  type EjecutarTransicionFormValues,
  ejecutarTransicionSchema,
} from "../schemas/flujo.schema";
import { downloadVersionHistorica } from "../services/flujo.service";
import type { Documento } from "../types/documento.types";

interface DocumentoFlujoDialogProps {
  documento: Documento | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DocumentoFlujoDialog({
  documento,
  open,
  onOpenChange,
}: DocumentoFlujoDialogProps) {
  const docId = documento?.id ?? null;
  const transicionesQuery = useTransicionesDocumentoQuery(docId, open);
  const historialQuery = useHistorialFlujoQuery(docId, open);
  const revisionesQuery = useRevisionesDocumentoQuery(docId, open);
  const mutation = useEjecutarTransicionMutation(docId ?? "");

  const form = useForm<EjecutarTransicionFormValues>({
    resolver: zodResolver(ejecutarTransicionSchema),
    defaultValues: { estadoDestino: "", comentario: "", evidencia: "" },
  });

  const selectedDestino = useWatch({
    control: form.control,
    name: "estadoDestino",
  });
  const selectedRegla = (transicionesQuery.data ?? []).find(
    (t) => t.estadoDestino === selectedDestino,
  );

  useEffect(() => {
    if (open) form.reset({ estadoDestino: "", comentario: "", evidencia: "" });
  }, [open, docId, form]);

  const onSubmit = (values: EjecutarTransicionFormValues) => {
    if (!docId) return;
    mutation.mutate(
      {
        estadoDestino: values.estadoDestino,
        comentario: values.comentario || undefined,
        evidencia: values.evidencia || undefined,
      },
      { onSuccess: () => form.reset() },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <span>Flujo y Revisiones</span>
            {documento && (
              <Badge variant="outline" className="font-mono text-xs">
                {documento.estado} · {documento.revision ?? "RV00"}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {documento?.codigo ?? documento?.titulo}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-3 border-b border-border/70 pb-4"
          noValidate
        >
          <FormField
            label="Siguiente acción disponible"
            required
            error={form.formState.errors.estadoDestino?.message}
          >
            <Controller
              control={form.control}
              name="estadoDestino"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Seleccionar transición..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(transicionesQuery.data ?? []).map((t) => (
                      <SelectItem key={t.id} value={t.estadoDestino}>
                        {t.etiqueta} ({t.estadoOrigen} → {t.estadoDestino})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField
            label="Comentario / Observaciones"
            htmlFor="flujo-comentario"
            required={selectedRegla?.requiereComentario}
          >
            <Input
              id="flujo-comentario"
              className="h-8 text-xs"
              placeholder="Detalle de revisión, observaciones o motivo..."
              {...form.register("comentario")}
            />
          </FormField>

          <FormField
            label="Evidencia de aprobación"
            htmlFor="flujo-evidencia"
            required={selectedRegla?.requiereEvidencia}
          >
            <Input
              id="flujo-evidencia"
              className="h-8 text-xs"
              placeholder="Acta, resolución o referencia verificable"
              {...form.register("evidencia")}
            />
          </FormField>

          {mutation.isError && (
            <ErrorAlert message={getApiErrorMessage(mutation.error)} />
          )}

          <DialogFooter>
            <Button
              type="submit"
              size="sm"
              className="h-8 text-xs"
              disabled={mutation.isPending || !selectedDestino}
            >
              {mutation.isPending && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              Ejecutar transición
            </Button>
          </DialogFooter>
        </form>

        <div className="space-y-3 text-xs">
          <div>
            <h4 className="mb-1.5 font-semibold">Revisiones registradas</h4>
            <div className="space-y-1">
              {(revisionesQuery.data ?? []).map((rev) => (
                <div
                  key={rev.id}
                  className="flex items-center justify-between rounded-md border border-border/70 px-2.5 py-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">
                      {rev.revision}
                    </span>
                    <Badge variant={rev.esVigente ? "default" : "secondary"}>
                      {rev.esVigente ? "Vigente" : rev.estado}
                    </Badge>
                    <span className="text-muted-foreground">
                      {rev.motivoCambio || rev.nombreArchivo}
                    </span>
                  </div>
                  {rev.alfrescoVersionId && docId && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-[11px]"
                      onClick={() =>
                        void downloadVersionHistorica(
                          docId,
                          rev.alfrescoVersionId!,
                          rev.nombreArchivo,
                        )
                      }
                    >
                      <Download className="mr-1 size-3" />
                      Descargar
                    </Button>
                  )}
                </div>
              ))}
              {!revisionesQuery.data?.length && (
                <p className="text-muted-foreground">
                  Sin revisiones adicionales registradas.
                </p>
              )}
            </div>
          </div>

          <div>
            <h4 className="mb-1.5 font-semibold">Historial de flujo</h4>
            <div className="space-y-1">
              {(historialQuery.data ?? []).map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-md border border-border/60 bg-muted/25 px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium flex items-center gap-1">
                      <CheckCircle2 className="size-3 text-primary" />
                      {ev.estadoAnterior} → {ev.estadoNuevo} ({ev.revision})
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {ev.creadoPor}
                    </span>
                  </div>
                  {ev.comentario && (
                    <p className="mt-0.5 text-muted-foreground">
                      {ev.comentario}
                    </p>
                  )}
                  {ev.evidencia && (
                    <p className="mt-0.5 font-mono text-[11px]">
                      Evidencia: {ev.evidencia}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
