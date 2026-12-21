import {
  Check,
  Clock,
  Code2,
  Copy,
  Filter,
  Globe,
  Hash,
  Layers,
  List,
  User,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AuditoriaLogItem } from "../services/auditoria.service";
import {
  formatAccionLabel,
  formatDetailPrimitive,
  formatRecursoTipoLabel,
  getAccionVisual,
} from "../utils/auditoria.display";

interface AuditoriaDetailSheetProps {
  log: AuditoriaLogItem | null;
  onClose: () => void;
  onFilterByUser?: (usuario: string) => void;
  onFilterByRecursoTipo?: (recursoTipo: string) => void;
}

export function AuditoriaDetailSheet({
  log,
  onClose,
  onFilterByUser,
  onFilterByRecursoTipo,
}: AuditoriaDetailSheetProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const visual = log ? getAccionVisual(log.accion) : null;
  const detailEntries = log?.detalle ? Object.entries(log.detalle) : [];

  return (
    <Sheet
      open={Boolean(log)}
      onOpenChange={(open) => {
        if (!open) {
          setShowRawJson(false);
          onClose();
        }
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        {log && visual && (
          <>
            <SheetHeader className="space-y-2 border-b border-border/70 px-4 py-3.5 pr-10">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 gap-1.5 px-2 text-[11px] font-medium",
                    visual.badgeClassName,
                  )}
                >
                  <span
                    className={cn("size-1.5 rounded-full", visual.dotClassName)}
                  />
                  {formatAccionLabel(log.accion)}
                </Badge>
                <Badge
                  variant="outline"
                  className="h-5 px-1.5 text-[10px] font-medium text-muted-foreground"
                >
                  {formatRecursoTipoLabel(log.recursoTipo)}
                </Badge>
              </div>
              <div className="space-y-0.5">
                <SheetTitle className="truncate text-sm">
                  {log.recursoNombre ?? log.recursoId ?? "Evento de auditoría"}
                </SheetTitle>
                <SheetDescription className="flex items-center gap-1.5 text-xs">
                  <Clock className="size-3 shrink-0" />
                  <span className="tabular-nums">
                    {formatDateTime(log.createdAt)}
                  </span>
                </SheetDescription>
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
              {/* Metadatos principales */}
              <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
                <div className="space-y-0.5">
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <User className="size-3" />
                    Usuario
                  </span>
                  <p className="truncate font-medium text-foreground">
                    {log.usuario}
                  </p>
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
                  <p className="font-mono text-[11px] text-foreground">
                    {log.accion}
                  </p>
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
                        onClick={() =>
                          void handleCopy("recursoId", log.recursoId!)
                        }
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

              <Separator />

              {/* Detalle del evento */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-foreground">
                    Detalle del evento
                  </h4>
                  {log.detalle && detailEntries.length > 0 && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px] text-muted-foreground"
                        onClick={() => setShowRawJson((prev) => !prev)}
                      >
                        {showRawJson ? (
                          <>
                            <List className="size-3" />
                            Tabla
                          </>
                        ) : (
                          <>
                            <Code2 className="size-3" />
                            JSON
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px] text-muted-foreground"
                        onClick={() =>
                          void handleCopy(
                            "json",
                            JSON.stringify(log.detalle, null, 2),
                          )
                        }
                      >
                        {copiedKey === "json" ? (
                          <>
                            <Check className="size-3 text-emerald-600" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" />
                            Copiar
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>

                {!log.detalle || detailEntries.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border/80 px-3 py-4 text-center text-xs text-muted-foreground">
                    Este evento no incluye metadatos adicionales.
                  </p>
                ) : showRawJson ? (
                  <pre className="max-h-72 overflow-auto rounded-md border border-border/70 bg-muted/35 p-3 font-mono text-[11px] leading-relaxed text-foreground">
                    {JSON.stringify(log.detalle, null, 2)}
                  </pre>
                ) : (
                  <div className="divide-y divide-border/60 rounded-md border border-border/70 bg-background">
                    {detailEntries.map(([key, value]) => {
                      const isNested =
                        typeof value === "object" &&
                        value !== null &&
                        !Array.isArray(value);
                      return (
                        <div
                          key={key}
                          className="grid grid-cols-12 gap-2 px-3 py-2 text-xs"
                        >
                          <span className="col-span-4 truncate font-mono text-[11px] text-muted-foreground">
                            {key}
                          </span>
                          <div className="col-span-8 min-w-0">
                            {isNested ? (
                              <pre className="overflow-x-auto rounded bg-muted/40 p-1.5 font-mono text-[10px] leading-snug text-foreground">
                                {JSON.stringify(value, null, 2)}
                              </pre>
                            ) : (
                              <span className="break-words font-mono text-[11px] text-foreground">
                                {formatDetailPrimitive(value)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {(onFilterByUser || onFilterByRecursoTipo) && (
              <SheetFooter className="flex-row items-center justify-between gap-2 border-t border-border/70 bg-muted/15 px-4 py-2.5">
                {onFilterByUser && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 flex-1 gap-1.5 text-xs"
                    onClick={() => {
                      onFilterByUser(log.usuario);
                      onClose();
                    }}
                  >
                    <Filter className="size-3" />
                    Ver este usuario
                  </Button>
                )}
                {onFilterByRecursoTipo && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 flex-1 gap-1.5 text-xs"
                    onClick={() => {
                      onFilterByRecursoTipo(log.recursoTipo);
                      onClose();
                    }}
                  >
                    <Layers className="size-3" />
                    Solo {formatRecursoTipoLabel(log.recursoTipo)}
                  </Button>
                )}
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
