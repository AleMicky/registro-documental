import { SearchInput } from "@/components/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { useEstadosDocumento } from "@/modules/documentos/hooks/useEstadosDocumento";
import {
  type DocumentosFiltros,
  FILTRO_TODOS,
} from "@/modules/documentos/utils/documentos-filtros.utils";
import type { Expediente } from "@/modules/expedientes";

interface DocumentosFiltersProps {
  /** Texto en edición; `filtros.search` es el ya aplicado. */
  search: string;
  filtros: DocumentosFiltros;
  expedientes: Expediente[];
  tipos: CatTipoDocumental[];
  onSearchChange: (value: string) => void;
  onChange: (cambios: Partial<DocumentosFiltros>) => void;
}

export function DocumentosFilters({
  search,
  filtros,
  expedientes,
  tipos,
  onSearchChange,
  onChange,
}: DocumentosFiltersProps) {
  const { opciones } = useEstadosDocumento();
  const selects = [
    {
      key: "expedienteId",
      label: "Expediente",
      todos: "Todos los expedientes",
      className: "sm:w-48",
      options: expedientes.map((exp) => ({
        value: exp.id,
        label: `${exp.codigo} — ${exp.titulo}`,
      })),
    },
    {
      key: "tipoDocumental",
      label: "Tipo documental",
      todos: "Todos los tipos",
      className: "sm:w-40",
      options: tipos.map((tipo) => ({
        value: tipo.codigo,
        label: `${tipo.codigo} — ${tipo.nombre}`,
      })),
    },
    {
      key: "estado",
      label: "Estado",
      todos: "Todos los estados",
      className: "sm:w-40",
      options: opciones,
    },
  ] as const;

  return (
    <div
      role="search"
      className="grid min-w-0 flex-1 grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap"
    >
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar código, título o archivo..."
        className="col-span-2 w-full sm:w-72 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
      />

      {selects.map(({ key, label, todos, className, options }) => (
        <div key={key} className={`min-w-0 last:col-span-2 ${className}`}>
          <Select
            value={filtros[key]}
            onValueChange={(value) => onChange({ [key]: value })}
          >
            <SelectTrigger
              size="sm"
              aria-label={`Filtrar por ${label.toLowerCase()}`}
              className="h-8 w-full text-xs"
            >
              <SelectValue placeholder={label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FILTRO_TODOS}>{todos}</SelectItem>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ))}
    </div>
  );
}
