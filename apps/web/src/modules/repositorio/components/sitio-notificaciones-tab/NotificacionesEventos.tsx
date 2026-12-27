import { type Control, Controller } from "react-hook-form";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { SitioNotificacionesFormValues } from "@/modules/repositorio/schemas/sitio-config.schema";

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

export function NotificacionesEventos({
  control,
}: {
  control: Control<SitioNotificacionesFormValues>;
}) {
  return (
    <div className="divide-y divide-border/60 rounded-lg border border-border/80">
      {EVENT_TOGGLES.map((item) => (
        <Controller
          key={item.name}
          control={control}
          name={item.name}
          render={({ field }) => (
            <label
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 transition-colors select-none hover:bg-muted/30",
                field.value && "bg-primary/[0.03]",
              )}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">
                  {item.title}
                </p>
                <p className="text-xs leading-snug text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      ))}
    </div>
  );
}
