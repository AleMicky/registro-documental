import { ArrowRight, Building2, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import type { RepositorioSitio } from "@/modules/repositorio/types/sitios.types";
import { SitioVisibilityBadge } from "@/modules/repositorio/components/SitioVisibilityBadge";

interface SitiosDirectorioCardContentProps {
  sitio: RepositorioSitio;
  setFormError: React.Dispatch<React.SetStateAction<string | null>>;
  setEditingSitio: React.Dispatch<
    React.SetStateAction<RepositorioSitio | null>
  >;
  setFormOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDeletingSitio: React.Dispatch<
    React.SetStateAction<RepositorioSitio | null>
  >;
}

export function SitiosDirectorioCardContent({
  sitio,
  setFormError,
  setEditingSitio,
  setFormOpen,
  setDeletingSitio,
}: SitiosDirectorioCardContentProps) {
  return (
    <CardContent className="flex h-full min-w-0 flex-col justify-between gap-3.5 p-4">
      <div className="min-w-0 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {sitio.title}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                /Sites/{sitio.id}
              </p>
            </div>
          </div>
          <SitioVisibilityBadge visibility={sitio.visibility} compact />
        </div>

        <p className="line-clamp-2 min-h-[2rem] text-xs leading-relaxed text-muted-foreground">
          {sitio.description || "Sin descripción registrada."}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="size-7 text-muted-foreground hover:text-foreground"
            title="Editar sitio"
            onClick={() => {
              setFormError(null);
              setEditingSitio(sitio);
              setFormOpen(true);
            }}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="Eliminar sitio"
            onClick={() => setDeletingSitio(sitio)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>

        <Button
          asChild
          size="sm"
          variant="secondary"
          className="h-7.5 gap-1.5 px-2.5 text-xs font-medium"
        >
          <Link to={`/repositorio/sitios/${encodeURIComponent(sitio.id)}`}>
            Configurar sitio
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    </CardContent>
  );
}
