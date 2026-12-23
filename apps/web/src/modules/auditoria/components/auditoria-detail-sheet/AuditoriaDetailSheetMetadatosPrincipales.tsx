import type { AuditoriaLogItem } from "@/modules/auditoria/services/auditoria.service";
import { Check, Copy, Globe, Hash, Layers, User } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuditoriaDetailSheetMetadatosPrincipalesProps {
  log: AuditoriaLogItem;
  handleCopy: (key: string, value: string) => Promise<void>;
  copiedKey: string | null;
}

export function AuditoriaDetailSheetMetadatosPrincipales({
  log,
  handleCopy,
  copiedKey,
}: AuditoriaDetailSheetMetadatosPrincipalesProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
      <div className="space-y-0.5">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <User className="size-3" />
          Usuario
        </span>
        <p className="truncate font-medium text-foreground">{log.usuario}</p>
      </div>

      <div className="space-y-0.5">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Globe className="size-3" />
          Dirección IP
        </span>
        <p className="truncate font-mono text-[11px] text-foreground">
          {log.ip ?? "—"}
        </p>
      </div>

      <div className="col-span-2 space-y-0.5">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Layers className="size-3" />
          Código de acción
        </span>
        <p className="font-mono text-[11px] text-foreground">{log.accion}</p>
      </div>

      {log.recursoId && (
        <div className="col-span-2 space-y-0.5">
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Hash className="size-3" />
            ID del recurso
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] text-foreground">
              {log.recursoId}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 shrink-0"
              onClick={() => void handleCopy("recursoId", log.recursoId!)}
              title="Copiar ID del recurso"
            >
              {copiedKey === "recursoId" ? (
                <Check className="size-3 text-emerald-600" />
              ) : (
                <Copy className="size-3 text-muted-foreground" />
              )}
            </Button>
          </div>
        </div>
      )}

      <div className="col-span-2 space-y-0.5">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Hash className="size-3" />
          ID del evento
        </span>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-mono text-[11px] text-muted-foreground">
            {log.id}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-6 shrink-0"
            onClick={() => void handleCopy("eventId", log.id)}
            title="Copiar ID del evento"
          >
            {copiedKey === "eventId" ? (
              <Check className="size-3 text-emerald-600" />
            ) : (
              <Copy className="size-3 text-muted-foreground" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
