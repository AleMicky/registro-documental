import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BulkRowItem } from "../../types";
import { useGrid } from "./grid-context";

const BASE = "h-5 max-w-[84px] gap-1 px-1.5 text-[11px] font-medium";

export function EstadoCelda({ row }: { row: BulkRowItem }) {
  const errores = Object.values(useGrid().errorsMap[row.id] ?? {});

  if (row.status === "uploading") {
    return (
      <Badge variant="secondary" className={BASE}>
        <Loader2 className="size-2.5 animate-spin text-primary" />
        Subiendo
      </Badge>
    );
  }
  if (row.status === "success") {
    const codigo = row.createdDocumento?.codigo;
    return (
      <Badge
        variant="outline"
        title={codigo ? `Registrado con código ${codigo}` : "Registrado"}
        className={`${BASE} border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400`}
      >
        <CheckCircle2 className="size-2.5 shrink-0" />
        <span className="truncate">{codigo || "Registrado"}</span>
      </Badge>
    );
  }
  if (row.status === "error") {
    return (
      <Badge
        variant="outline"
        title={row.errorMessage ?? "Error al subir"}
        className={`${BASE} border-destructive/40 bg-destructive/10 text-destructive`}
      >
        <AlertCircle className="size-2.5 shrink-0" />
        Falló
      </Badge>
    );
  }
  if (errores.length > 0) {
    return (
      <Badge
        variant="outline"
        title={errores.join(" ")}
        className={`${BASE} border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300`}
      >
        <AlertCircle className="size-2.5 shrink-0" />
        {errores.length === 1 ? "Falta 1" : `Faltan ${errores.length}`}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className={`${BASE} text-muted-foreground`}>
      <Clock className="size-2.5 shrink-0" />
      Listo
    </Badge>
  );
}
