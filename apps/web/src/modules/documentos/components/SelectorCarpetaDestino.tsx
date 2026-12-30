import { FolderInput, Loader2, ShieldAlert } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAlfrescoFolderPermissions } from "@/modules/alfresco";
import type { SelectedSpaceFolder } from "../types";
import { MisEspaciosTree } from "./MisEspaciosTree";

interface SelectorCarpetaDestinoProps {
  /** Carpeta donde está el documento: no sirve como destino. */
  actual: SelectedSpaceFolder | null;
  destino: SelectedSpaceFolder | null;
  onChange: (destino: SelectedSpaceFolder) => void;
}

const rutaDe = (carpeta: SelectedSpaceFolder | null) =>
  carpeta
    ? [
        carpeta.rootFolderId ?? "",
        ...(carpeta.ancestors ?? []).map((a) => a.folderId),
        carpeta.folderId,
      ]
    : [];

/** Árbol para elegir una carpeta e indicar si se puede dejar un archivo en ella. */
export function SelectorCarpetaDestino({
  actual,
  destino,
  onChange,
}: SelectorCarpetaDestinoProps) {
  const permisos = useAlfrescoFolderPermissions(
    destino?.folderId ?? null,
    destino?.siteId,
  );
  const esActual = destino !== null && destino.folderId === actual?.folderId;
  const problema = esActual
    ? "El documento ya está en esta carpeta."
    : permisos.isError
      ? getApiErrorMessage(permisos.error)
      : permisos.data && !permisos.data.canUpload
        ? permisos.data.reason
        : null;

  return (
    <div className="min-w-0 space-y-2">
      <div className="max-h-72 min-w-0 overflow-y-auto rounded-md border [&_[data-slot=card]]:border-0">
        <MisEspaciosTree
          selectedFolderId={(destino ?? actual)?.folderId ?? null}
          pathIds={[...rutaDe(actual), ...rutaDe(destino)]}
          onSelectFolder={onChange}
        />
      </div>

      {destino && (
        <div
          aria-live="polite"
          className={cn(
            "flex min-w-0 items-start gap-2 rounded-md border px-3 py-2 text-xs",
            problema
              ? "border-amber-500/40 bg-amber-500/8 text-amber-800 dark:text-amber-300"
              : "border-border bg-muted/30",
          )}
        >
          {permisos.isLoading ? (
            <Loader2 className="size-4 shrink-0 animate-spin" />
          ) : problema ? (
            <ShieldAlert className="size-4 shrink-0" />
          ) : (
            <FolderInput className="size-4 shrink-0 text-primary" />
          )}
          <div className="min-w-0">
            <p className="font-medium break-words">
              {problema ? "" : "Se moverá a: "}
              {destino.displayPath}
            </p>
            {problema && <p className="break-words">{problema}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
