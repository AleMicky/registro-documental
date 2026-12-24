import {
  Building2,
  Check,
  Copy,
  MoreVertical,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/lib/toast";
import { SitioVisibilityBadge } from "@/modules/repositorio/components/SitioVisibilityBadge";
import type { RepositorioSitio } from "@/modules/repositorio/types/sitios.types";

interface SitioConfigHeaderProps {
  sitio: RepositorioSitio;
  totalMiembros: number;
  onShowMembers: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function SitioConfigHeader({
  sitio,
  totalMiembros,
  onShowMembers,
  onEdit,
  onDelete,
}: SitioConfigHeaderProps) {
  const [copied, setCopied] = useState(false);
  const path = `/Sites/${sitio.id}`;

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(true);
      toast.success("Ruta copiada", path);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("No se pudo copiar la ruta");
    }
  };

  return (
    <Card className="gap-0 overflow-hidden border-border/80 py-0">
      <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 className="size-5" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
                {sitio.title}
              </h1>
              <SitioVisibilityBadge visibility={sitio.visibility} />
            </div>
            {sitio.description && (
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
                {sitio.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <button
                type="button"
                onClick={() => void handleCopyPath()}
                title="Copiar ruta del sitio"
                aria-label={`Copiar ruta ${path}`}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-md border border-border/70 bg-muted/50 px-2 py-0.5 font-mono transition-colors hover:bg-muted hover:text-foreground"
              >
                <span className="truncate">{path}</span>
                {copied ? (
                  <Check className="size-3 shrink-0 text-emerald-600" />
                ) : (
                  <Copy className="size-3 shrink-0 opacity-70" />
                )}
              </button>
              <button
                type="button"
                onClick={onShowMembers}
                className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-muted hover:text-foreground"
              >
                <Users className="size-3" />
                {totalMiembros} miembro{totalMiembros === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            onClick={onEdit}
          >
            <Pencil className="size-3.5" />
            Editar sitio
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="size-8"
                aria-label="Más acciones del sitio"
              >
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={onDelete}
                className="gap-2 text-xs text-destructive focus:text-destructive"
              >
                <Trash2 className="size-3.5 text-destructive" />
                Enviar sitio a la papelera
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
