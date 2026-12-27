import {
  FileSpreadsheet,
  FolderTree,
  List,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
  navigate,
  handleNavigateNew,
}: DocumentosCompactHeaderProps) {
  const count =
    isTodosView && meta
      ? `${meta.total} registro(s)`
      : isEspaciosView && selectedFolder && folderDocsQuery.data
        ? `${folderDocsQuery.data.items.length} archivo(s)`
        : null;

  const views = [
    { mode: "espacios", label: "Mis espacios", icon: FolderTree },
    { mode: "todos", label: "Todos los registros", icon: List },
  ] as const;
  const activeMode = isEspaciosView ? "espacios" : "todos";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">
          Documentos
        </h1>
        <nav className="inline-flex rounded-lg border border-border/80 bg-muted/40 p-0.5">
          {views.map(({ mode, label, icon: Icon }) => (
            <button
              key={mode}
              type="button"
              aria-current={activeMode === mode ? "page" : undefined}
              onClick={() => handleViewModeChange(mode)}
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                activeMode === mode
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </nav>
        {count && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {count}
          </span>
        )}
      </div>

      {isTodosView && (
        <div className="flex flex-wrap items-center gap-2">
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
                "size-4",
                documentosQuery.isFetching && "animate-spin",
              )}
            />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            onClick={() => navigate("/carga-masiva")}
          >
            <FileSpreadsheet className="size-4" />
            Carga masiva
          </Button>
          <Button
            type="button"
            className="h-8 gap-1.5 text-xs"
            onClick={() => handleNavigateNew(null)}
          >
            <Upload className="size-4" />
            Subir documento
          </Button>
        </div>
      )}
    </div>
  );
}
