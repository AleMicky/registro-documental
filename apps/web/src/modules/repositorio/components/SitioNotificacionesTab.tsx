import { zodResolver } from "@hookform/resolvers/zod";
import { Bell, Loader2, Mail, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ErrorAlert, FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "@/lib/toast";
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
    <form onSubmit={onSubmit} className="space-y-4">
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="gap-0 border-border/80 py-0">
        <CardHeader className="flex flex-col gap-2 border-b border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Mail className="size-4 text-primary" />
            <div>
              <CardTitle className="text-sm font-semibold">
                Correo y Notificaciones del Sitio
              </CardTitle>
              <CardDescription className="text-xs">
                Define el buzón responsable, destinatarios y eventos que
                disparan avisos por correo en este sitio.
              </CardDescription>
            </div>
          </div>
          <Button
            type="submit"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            disabled={upsertMutation.isPending}
          >
            {upsertMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            Guardar correo
          </Button>
        </CardHeader>

        <CardContent className="space-y-4 p-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/35 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <Bell className="size-4 text-primary" />
              <div>
                <p className="text-xs font-medium text-foreground">
                  Habilitar notificaciones por correo en este sitio
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Control maestro para el envío de alertas y avisos del flujo
                  documental del sitio.
                </p>
              </div>
            </div>
            <Controller
              control={form.control}
              name="notificacionesActivas"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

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

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2.5">
              <div>
                <p className="text-xs font-medium">Alertas de retención</p>
                <p className="text-[11px] text-muted-foreground">
                  Avisar antes del vencimiento de retención documental.
                </p>
              </div>
              <Controller
                control={form.control}
                name="alertasRetencionActivas"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2.5">
              <div>
                <p className="text-xs font-medium">Subida de documentos</p>
                <p className="text-[11px] text-muted-foreground">
                  Notificar cuando se registra un documento nuevo.
                </p>
              </div>
              <Controller
                control={form.control}
                name="notificarSubida"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2.5">
              <div>
                <p className="text-xs font-medium">Envío a revisión</p>
                <p className="text-[11px] text-muted-foreground">
                  Notificar a revisores cuando un documento entra en revisión.
                </p>
              </div>
              <Controller
                control={form.control}
                name="notificarRevision"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2.5">
              <div>
                <p className="text-xs font-medium">Aprobación / Rechazo</p>
                <p className="text-[11px] text-muted-foreground">
                  Notificar al autor el resultado final de aprobación.
                </p>
              </div>
              <Controller
                control={form.control}
                name="notificarAprobacion"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
