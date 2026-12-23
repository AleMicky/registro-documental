import { ArrowLeft, FileSpreadsheet, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Props {
  rowCount: number;
  isUploading: boolean;
  onClearAll: () => void;
  onGoToDocuments: () => void;
}

export function CargaMasivaHeader({
  rowCount,
  isUploading,
  onClearAll,
  onGoToDocuments,
}: Props) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
            <FileSpreadsheet className="size-5 text-primary" />
            Carga masiva de documentos
          </h1>
          {rowCount > 0 && (
            <Badge
              variant="secondary"
              className="h-5 px-2 font-mono text-[11px] font-medium tabular-nums"
            >
              {rowCount} archivo(s)
            </Badge>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Edita fichas documentales en formato hoja de cálculo, pega bloques
          desde Excel y registra el lote secuencialmente en Alfresco y
          PostgreSQL.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {rowCount > 0 && !isUploading && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 px-2.5 text-xs text-destructive hover:text-destructive"
            onClick={onClearAll}
          >
            <Trash2 className="size-3.5" />
            Vaciar grilla
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 px-3 text-xs"
          onClick={onGoToDocuments}
        >
          <ArrowLeft className="size-3.5" />
          Ir a documentos
        </Button>
      </div>
    </div>
  );
}
