import {
  FileSpreadsheet,
  FolderTree,
  List,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CargaMasivaLocationState } from "@/modules/documentos/types";
import { useDocumentosPageState } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageState";
import { useDocumentosPageActions } from "@/modules/documentos/hooks/documentos-page/useDocumentosPageActions";

interface DocumentosCompactHeaderProps {
  isTodosView: ReturnType<typeof useDocumentosPageState>["isTodosView"];
  meta: ReturnType<typeof useDocumentosPageActions>["meta"];
  isEspaciosView: ReturnType<typeof useDocumentosPageState>["isEspaciosView"];
  selectedFolder: ReturnType<typeof useDocumentosPageState>["selectedFolder"];
  folderDocsQuery: ReturnType<typeof useDocumentosPageState>["folderDocsQuery"];
  handleViewModeChange: ReturnType<
    typeof useDocumentosPageState
  >["handleViewModeChange"];
  documentosQuery: ReturnType<typeof useDocumentosPageState>["documentosQuery"];
  expedienteFilter: ReturnType<
    typeof useDocumentosPageState
  >["expedienteFilter"];
  navigate: ReturnType<typeof useDocumentosPageState>["navigate"];
  handleNavigateNew: ReturnType<
    typeof useDocumentosPageState
  >["handleNavigateNew"];
}

export function DocumentosCompactHeader({
  isTodosView,
  meta,
  isEspaciosView,
  selectedFolder,
  folderDocsQuery,
  handleViewModeChange,
  documentosQuery,
  expedienteFilter,
  navigate,
  handleNavigateNew,
}: DocumentosCompactHeaderProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Documentos
          </h1>
          {isTodosView && meta && (
            <Badge
              variant="secondary"
              className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
            >
              {meta.total} registro(s)
            </Badge>
          )}
          {isEspaciosView && selectedFolder && folderDocsQuery.data && (
            <Badge
              variant="secondary"
              className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
            >
              {folderDocsQuery.data.items.length} archivo(s)
            </Badge>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Explora tus espacios en Alfresco, verifica permisos por carpeta y
          gestiona fichas documentales.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border/80 bg-muted/40 p-0.5">
          <Button
            type="button"
            size="sm"
            variant={isEspaciosView ? "secondary" : "ghost"}
            className="h-7.5 gap-1.5 rounded-md px-2.5 text-xs"
            onClick={() => handleViewModeChange("espacios")}
          >
            <FolderTree className="size-3.5" />
            Mis espacios
          </Button>
          <Button
            type="button"
            size="sm"
            variant={isTodosView ? "secondary" : "ghost"}
            className="h-7.5 gap-1.5 rounded-md px-2.5 text-xs"
            onClick={() => handleViewModeChange("todos")}
          >
            <List className="size-3.5" />
            Todos los registros
          </Button>
        </div>

        {isTodosView && (
          <>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-8 shrink-0"
              title="Actualizar listado"
              aria-label="Actualizar listado"
              disabled={documentosQuery.isFetching}
              onClick={() => void documentosQuery.refetch()}
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  documentosQuery.isFetching && "animate-spin",
                )}
              />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 px-2.5 text-xs"
              onClick={() => {
                const state: CargaMasivaLocationState = {
                  expedienteId:
                    expedienteFilter !== "ALL" ? expedienteFilter : null,
                };
                navigate("/carga-masiva", { state });
              }}
            >
              <FileSpreadsheet className="size-3.5" />
              Carga masiva
            </Button>

            <Button
              type="button"
              size="sm"
              className="h-8 gap-1.5 px-3 text-xs"
              onClick={() => handleNavigateNew(null)}
            >
              <Upload className="size-3.5" />
              Subir documento
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
