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
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Documentos
            </h1>
            {count && (
              <Badge variant="secondary" className="tabular-nums">
                {count}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Explora tus espacios en Alfresco, verifica permisos por carpeta y
            gestiona fichas documentales.
          </p>
        </div>

        {isTodosView && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-9 shrink-0"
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
              className="h-9 gap-2"
              onClick={() => navigate("/carga-masiva")}
            >
              <FileSpreadsheet className="size-4" />
              Carga masiva
            </Button>
            <Button
              type="button"
              className="h-9 gap-2"
              onClick={() => handleNavigateNew(null)}
            >
              <Upload className="size-4" />
              Subir documento
            </Button>
          </div>
        )}
      </div>

      <nav className="flex gap-5 border-b border-border">
        {views.map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            aria-current={activeMode === mode ? "page" : undefined}
            onClick={() => handleViewModeChange(mode)}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-0.5 pb-2 text-sm font-medium transition-colors",
              activeMode === mode
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
