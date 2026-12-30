import { FolderInput } from "lucide-react";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSitiosQuery } from "../hooks/useSitios";
import type { RepositorioSitio } from "../types/sitios.types";
import { type SelectedSiteFolder, SitioFolderTree } from "./SitioFolderTree";

interface SelectorCarpetaSitioProps {
  sitioInicial: RepositorioSitio;
  /** Carpeta que no debe ofrecerse: no puede ir dentro de sí misma. */
  ocultarId?: string;
  destino: SelectedSiteFolder | null;
  onChange: (destino: SelectedSiteFolder | null) => void;
}

/** Elige una carpeta del sitio actual o de otro sitio. */
export function SelectorCarpetaSitio({
  sitioInicial,
  ocultarId,
  destino,
  onChange,
}: SelectorCarpetaSitioProps) {
  const [sitioId, setSitioId] = useState(sitioInicial.id);
  const sitios = (useSitiosQuery().data?.items ?? []).filter(
    (s) => s.documentLibraryId,
  );
  const sitio = sitios.find((s) => s.id === sitioId) ?? sitioInicial;

  return (
    <div className="min-w-0 space-y-2">
      {sitios.length > 1 && (
        <Select
          value={sitio.id}
          onValueChange={(id) => {
            setSitioId(id);
            onChange(null);
          }}
        >
          <SelectTrigger className="h-8 w-full text-xs" aria-label="Sitio">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sitios.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {sitio.documentLibraryId && (
        <div className="max-h-72 min-w-0 overflow-y-auto">
          <SitioFolderTree
            key={sitio.id}
            documentLibraryId={sitio.documentLibraryId}
            siteTitle={sitio.title}
            selectedNodeId={destino?.nodeId ?? ""}
            ocultarId={ocultarId}
            onSelect={onChange}
          />
        </div>
      )}

      {destino && (
        <p
          aria-live="polite"
          className="flex min-w-0 items-start gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs"
        >
          <FolderInput className="size-4 shrink-0 text-primary" />
          <span className="min-w-0 break-words">
            Destino: {[...destino.ancestors, destino.label].join(" / ")}
          </span>
        </p>
      )}
    </div>
  );
}
