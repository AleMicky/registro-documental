import { Globe } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog, ErrorAlert } from "@/components/common";
import { cn } from "@/lib/utils";
import { CarpetaAccesoPanel } from "@/modules/repositorio/components/sitio-accesos/CarpetaAccesoPanel";
import {
  type SelectedSiteFolder,
  SitioFolderTree,
} from "@/modules/repositorio/components/SitioFolderTree";
import { SitioMiembrosPanel } from "@/modules/repositorio/components/SitioMiembrosPanel";
import type { RepositorioAutoridadesResponse } from "@/modules/repositorio/types/autoridades.types";
import type { RepositorioSitio } from "@/modules/repositorio/types/sitios.types";
import { useUnsavedChangesStore } from "@/store/unsaved-changes.store";

interface SitioAccesosTabProps {
  sitio: RepositorioSitio;
  autoridades: RepositorioAutoridadesResponse | undefined;
  /** `null` representa "Todo el sitio". */
  folder: SelectedSiteFolder | null;
  onFolderChange: (folder: SelectedSiteFolder | null) => void;
}

export function SitioAccesosTab({
  sitio,
  autoridades,
  folder,
  onFolderChange,
}: SitioAccesosTabProps) {
  const [pending, setPending] = useState<{
    folder: SelectedSiteFolder | null;
  } | null>(null);

  const select = (next: SelectedSiteFolder | null) => {
    if (next?.nodeId === folder?.nodeId) return;
    if (useUnsavedChangesStore.getState().dirtyForms.size > 0) {
      setPending({ folder: next });
    } else {
      onFolderChange(next);
    }
  };

  if (!sitio.documentLibraryId) {
    return (
      <ErrorAlert message="Este sitio no tiene una biblioteca documental (documentLibrary) inicializada en Alfresco." />
    );
  }

  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
      <div className="min-w-0 space-y-2">
        <button
          type="button"
          onClick={() => select(null)}
          aria-current={folder ? undefined : "true"}
          className={cn(
            "flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors",
            folder
              ? "border-border/80 bg-card hover:bg-muted/50"
              : "border-primary/40 bg-primary/10 text-primary",
          )}
        >
          <Globe className="size-3.5 shrink-0" />
          Todo el sitio
        </button>
        <SitioFolderTree
          documentLibraryId={sitio.documentLibraryId}
          siteTitle={sitio.title}
          selectedNodeId={folder?.nodeId ?? ""}
          onSelect={select}
        />
      </div>

      <div className="min-w-0">
        {folder ? (
          <CarpetaAccesoPanel
            key={folder.nodeId}
            siteId={sitio.id}
            nodeId={folder.nodeId}
            folderLabel={folder.label}
            autoridades={autoridades}
          />
        ) : (
          <SitioMiembrosPanel sitio={sitio} autoridades={autoridades} />
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Cambios sin guardar"
        description="Si cambia de elemento se perderán los cambios que no ha guardado."
        confirmLabel="Descartar y cambiar"
        cancelLabel="Seguir editando"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) onFolderChange(pending.folder);
          setPending(null);
        }}
      />
    </div>
  );
}
