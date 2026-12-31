import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useEstadosDocumento } from "@/modules/documentos/hooks/useEstadosDocumento";
import {
  type DocumentosFiltros,
  FILTRO_TODOS,
} from "@/modules/documentos/utils/documentos-filtros.utils";
import type { Expediente } from "@/modules/expedientes";

interface DocumentosFiltrosActivosProps {
  filtros: DocumentosFiltros;
  expedientes: Expediente[];
  tipos: CatTipoDocumental[];
  onChange: (cambios: Partial<DocumentosFiltros>) => void;
  onClearSearch: () => void;
  onReset: () => void;
}

/** Filtros aplicados; cada uno se puede quitar por separado. */
export function DocumentosFiltrosActivos({
  filtros,
  expedientes,
  tipos,
  onChange,
  onClearSearch,
  onReset,
}: DocumentosFiltrosActivosProps) {
  const { etiqueta } = useEstadosDocumento();
  const { search, expedienteId, tipoDocumental, estado } = filtros;
  const chips = [
    search && { label: "Texto", value: `«${search}»`, onRemove: onClearSearch },
    expedienteId !== FILTRO_TODOS && {
      label: "Expediente",
      value:
        expedientes.find((exp) => exp.id === expedienteId)?.codigo ??
        "seleccionado",
      onRemove: () => onChange({ expedienteId: FILTRO_TODOS }),
    },
    tipoDocumental !== FILTRO_TODOS && {
      label: "Tipo",
      value:
        tipos.find((tipo) => tipo.codigo === tipoDocumental)?.nombre ??
        tipoDocumental,
      onRemove: () => onChange({ tipoDocumental: FILTRO_TODOS }),
    },
    estado !== FILTRO_TODOS && {
      label: "Estado",
      value: etiqueta(estado),
      onRemove: () => onChange({ estado: FILTRO_TODOS }),
    },
  ].filter((chip) => typeof chip === "object");

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {chips.map(({ label, value, onRemove }) => (
        <span
          key={label}
          className="inline-flex h-6 max-w-full min-w-0 items-center gap-1 rounded-full border border-border/80 bg-muted/40 pr-1 pl-2.5 text-xs"
        >
          <span className="shrink-0 text-muted-foreground">{label}:</span>
          <span className="max-w-56 truncate font-medium" title={value}>
            {value}
          </span>
          <button
            type="button"
            aria-label={`Quitar filtro ${label}`}
            onClick={onRemove}
            className="shrink-0 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
        onClick={onReset}
      >
        Limpiar todo
      </Button>
    </div>
  );
}
