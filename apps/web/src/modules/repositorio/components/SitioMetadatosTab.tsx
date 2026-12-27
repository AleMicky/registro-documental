import { ErrorAlert } from "@/components/common";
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
    <CarpetaMetadatosPanel
      siteId={sitio.id}
      nodeId={sitio.documentLibraryId}
      folderName={sitio.title}
    />
  );
}
