import { zodResolver } from "@hookform/resolvers/zod";
import { Bell, Loader2, Mail, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useUpsertSitioConfigMutation } from "../hooks/useSitioConfig";
import {
  type SitioNotificacionesFormValues,
  sitioNotificacionesFormSchema,
} from "../schemas/sitio-config.schema";
import type { SitioConfigDetalle } from "../types/sitio-config.types";

interface SitioNotificacionesTabProps {
  siteId: string;
  detalle: SitioConfigDetalle;
}

const EVENT_TOGGLES: Array<{
  name:
    | "alertasRetencionActivas"
    | "notificarSubida"
    | "notificarRevision"
    | "notificarAprobacion";
  title: string;
  description: string;
}> = [
  {
    name: "alertasRetencionActivas",
    title: "Alertas de retención",
    description: "Avisar antes del vencimiento de retención documental.",
  },
  {
    name: "notificarSubida",
    title: "Subida de documentos",
    description: "Notificar cuando se registra un documento nuevo en el sitio.",
  },
  {
    name: "notificarRevision",
    title: "Envío a revisión",
    description: "Notificar a revisores cuando un documento entra en revisión.",
  },
  {
    name: "notificarAprobacion",
    title: "Aprobación / Rechazo",
    description: "Notificar al autor el resultado final de aprobación.",
  },
];

export function SitioNotificacionesTab({
  siteId,
  detalle,
}: SitioNotificacionesTabProps) {
  const [actionError, setActionError] = useState<string | null>(null);
  const upsertMutation = useUpsertSitioConfigMutation();

  const form = useForm<SitioNotificacionesFormValues>({
    resolver: zodResolver(sitioNotificacionesFormSchema),
    defaultValues: {
      notificacionesActivas: detalle.config?.notificacionesActivas ?? false,
      correoRemitente: detalle.config?.correoRemitente ?? "",
      correosTexto: (detalle.config?.correosNotificacion ?? []).join(", "),
      alertasRetencionActivas: detalle.config?.alertasRetencionActivas ?? true,
      diasAvisoRetencion: String(detalle.config?.diasAvisoRetencion ?? 30),
      notificarSubida: detalle.config?.notificarSubida ?? false,
      notificarRevision: detalle.config?.notificarRevision ?? true,
      notificarAprobacion: detalle.config?.notificarAprobacion ?? true,
    },
  });

  const notificacionesActivas = useWatch({
    control: form.control,
    name: "notificacionesActivas",
  });

  useEffect(() => {
    form.reset({
      notificacionesActivas: detalle.config?.notificacionesActivas ?? false,
      correoRemitente: detalle.config?.correoRemitente ?? "",
      correosTexto: (detalle.config?.correosNotificacion ?? []).join(", "),
      alertasRetencionActivas: detalle.config?.alertasRetencionActivas ?? true,
      diasAvisoRetencion: String(detalle.config?.diasAvisoRetencion ?? 30),
      notificarSubida: detalle.config?.notificarSubida ?? false,
      notificarRevision: detalle.config?.notificarRevision ?? true,
      notificarAprobacion: detalle.config?.notificarAprobacion ?? true,
    });
  }, [detalle, form]);

  const onSubmit = form.handleSubmit((values) => {
    setActionError(null);
    const correosNotificacion = values.correosTexto
      .split(/[\n,;]+/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    upsertMutation.mutate(
      {
        siteId,
        payload: {
          notificacionesActivas: values.notificacionesActivas,
          correoRemitente: values.correoRemitente.trim() || null,
          correosNotificacion,
          alertasRetencionActivas: values.alertasRetencionActivas,
          diasAvisoRetencion: Number.parseInt(values.diasAvisoRetencion, 10),
          notificarSubida: values.notificarSubida,
          notificarRevision: values.notificarRevision,
          notificarAprobacion: values.notificarAprobacion,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            "Notificaciones y correo guardados",
            "Se actualizó la política de avisos del sitio.",
          );
        },
        onError: (err) => setActionError(getApiErrorMessage(err)),
      },
    );
  });

  return (
    <form onSubmit={onSubmit} className="min-w-0 space-y-4">
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="min-w-0 gap-0 overflow-hidden border-border/80 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Mail className="size-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">
                Correo y Notificaciones del Sitio
              </h3>
              <p className="text-xs text-muted-foreground">
                Define el buzón responsable, destinatarios y eventos que
                disparan avisos por correo en este sitio.
              </p>
            </div>
          </div>
          <Button
            type="submit"
            size="sm"
            className="h-8 shrink-0 gap-1.5 text-xs"
            disabled={upsertMutation.isPending}
          >
            {upsertMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            Guardar correo
          </Button>
        </div>

        <CardContent className="space-y-4 p-4">
          <Controller
            control={form.control}
            name="notificacionesActivas"
            render={({ field }) => (
              <label
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition-colors select-none",
                  field.value
                    ? "border-primary/35 bg-primary/[0.04]"
                    : "border-border/80 bg-muted/30 hover:bg-muted/45",
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Bell className="size-4 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground">
                      Habilitar notificaciones por correo en este sitio
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Control maestro para el envío de alertas y avisos del
                      flujo documental del sitio.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />

          <div
            className={cn(
              "space-y-4 transition-opacity",
              !notificacionesActivas && "opacity-65",
            )}
          >
            <div className="grid gap-3 md:grid-cols-2">
              <FormField
                label="Correo remitente / buzón responsable"
                error={form.formState.errors.correoRemitente?.message}
              >
                <Input
                  {...form.register("correoRemitente")}
                  type="email"
                  placeholder="documentos.sitio@ende.bo"
                  className="h-9 text-xs"
                />
              </FormField>

              <FormField
                label="Días de anticipación para alertas de retención"
                error={form.formState.errors.diasAvisoRetencion?.message}
              >
                <Input
                  {...form.register("diasAvisoRetencion")}
                  type="number"
                  min={1}
                  max={365}
                  className="h-9 text-xs"
                />
              </FormField>
            </div>

            <FormField
              label="Correos destinatarios (separados por coma o salto de línea)"
              error={form.formState.errors.correosTexto?.message}
            >
              <textarea
                {...form.register("correosTexto")}
                rows={3}
                placeholder="responsable@ende.bo, archivo@ende.bo"
                className="flex min-h-[76px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-2xs transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
            </FormField>

            <div className="space-y-2 border-t border-border/60 pt-3">
              <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Eventos que disparan correo
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {EVENT_TOGGLES.map((item) => (
                  <Controller
                    key={item.name}
                    control={form.control}
                    name={item.name}
                    render={({ field }) => (
                      <label
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 transition-colors select-none",
                          field.value
                            ? "border-primary/30 bg-primary/[0.03]"
                            : "border-border/80 bg-background hover:bg-muted/30",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground">
                            {item.title}
                          </p>
                          <p className="text-[11px] leading-snug text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </label>
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
