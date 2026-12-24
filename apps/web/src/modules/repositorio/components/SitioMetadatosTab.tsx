import { Info } from "lucide-react";
import { ErrorAlert } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import type { RepositorioSitio } from "../types/sitios.types";
import { CarpetaMetadatosPanel } from "./CarpetaMetadatosPanel";

interface SitioMetadatosTabProps {
  sitio: RepositorioSitio;
}

export function SitioMetadatosTab({ sitio }: SitioMetadatosTabProps) {
  if (!sitio.documentLibraryId) {
    return (
      <ErrorAlert message="El sitio no tiene una biblioteca documental configurada para gestionar metadatos." />
    );
  }

  return (
    <div className="space-y-3">
      <Card className="gap-0 border-primary/20 bg-primary/5 py-0">
        <CardContent className="flex items-start gap-2.5 p-3.5 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            Los metadatos y campos obligatorios configurados aquí se aplican a
            la biblioteca raíz del sitio ({" "}
            <span className="font-medium text-foreground">{sitio.title}</span> )
            y se heredan automáticamente a todas sus subcarpetas, salvo que una
            carpeta específica defina su propia regla.
          </p>
        </CardContent>
      </Card>

      <CarpetaMetadatosPanel
        siteId={sitio.id}
        nodeId={sitio.documentLibraryId}
        folderName={sitio.title}
      />
    </div>
  );
}
