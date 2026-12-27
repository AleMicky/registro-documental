import { useTrackUnsavedChanges } from "@/store/unsaved-changes.store";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ErrorAlert,
  FormField,
  FormSaveBar,
  FormSection,
} from "@/components/common";
import { Card } from "@/components/ui/card";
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

import { NotificacionesEventos } from "./sitio-notificaciones-tab/NotificacionesEventos";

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

  useTrackUnsavedChanges(form.formState.isDirty);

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
    <form onSubmit={onSubmit} className="min-w-0 space-y-3" noValidate>
      {actionError && <ErrorAlert message={actionError} />}

      <Card className="min-w-0 gap-0 divide-y divide-border/70 overflow-hidden border-border/80 py-0">
        <FormSection
          title="Envío de correo"
          description="Control maestro de las alertas y avisos del flujo documental del sitio."
        >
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
                <span className="flex min-w-0 items-center gap-2.5 text-xs font-medium text-foreground">
                  <Bell className="size-4 shrink-0 text-primary" />
                  Habilitar notificaciones por correo en este sitio
                </span>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />
        </FormSection>

        <div
          className={cn(
            "divide-y divide-border/70 transition-opacity",
            !notificacionesActivas && "opacity-65",
          )}
        >
          <FormSection
            title="Remitente y destinatarios"
            description="Buzón responsable del sitio y quiénes reciben los avisos."
          >
            <FormField
              label="Correo remitente / buzón responsable"
              htmlFor="notif-remitente"
              error={form.formState.errors.correoRemitente?.message}
            >
              <Input
                {...form.register("correoRemitente")}
                id="notif-remitente"
                type="email"
                placeholder="documentos.sitio@ende.bo"
                className="h-9 text-xs"
              />
            </FormField>

            <FormField
              label="Correos destinatarios"
              htmlFor="notif-destinatarios"
              hint="Sepáralos con coma, punto y coma o salto de línea."
              error={form.formState.errors.correosTexto?.message}
            >
              <textarea
                {...form.register("correosTexto")}
                id="notif-destinatarios"
                rows={3}
                placeholder="responsable@ende.bo, archivo@ende.bo"
                className="flex min-h-[76px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-2xs transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
            </FormField>
          </FormSection>

          <FormSection
            title="Eventos que disparan correo"
            description="Activa solo los avisos que el equipo necesita."
          >
            <NotificacionesEventos control={form.control} />

            <div className="max-w-xs">
              <FormField
                label="Días de anticipación para alertas de retención"
                htmlFor="notif-dias"
                error={form.formState.errors.diasAvisoRetencion?.message}
              >
                <Input
                  {...form.register("diasAvisoRetencion")}
                  id="notif-dias"
                  type="number"
                  min={1}
                  max={365}
                  className="h-9 text-xs"
                />
              </FormField>
            </div>
          </FormSection>
        </div>
      </Card>

      <FormSaveBar
        isDirty={form.formState.isDirty}
        isSaving={upsertMutation.isPending}
        onDiscard={() => form.reset()}
      />
    </form>
  );
}
