import { useEstadosDocumento } from "@/modules/documentos/hooks/useEstadosDocumento";
import { RotateCcw } from "lucide-react";
import { SearchInput } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Expediente } from "@/modules/expedientes";

interface DocumentosFiltersProps {
  search: string;
  expedienteId: string;
  estado: string;
  expedientes: Expediente[];
  onSearchChange: (value: string) => void;
  onExpedienteChange: (value: string) => void;
  onEstadoChange: (value: string) => void;
  onReset?: () => void;
}

export function DocumentosFilters({
  search,
  expedienteId,
  estado,
  expedientes,
  onSearchChange,
  onExpedienteChange,
  onEstadoChange,
  onReset,
}: DocumentosFiltersProps) {
  const { opciones } = useEstadosDocumento();
  const hasFilters =
    Boolean(search.trim()) || expedienteId !== "ALL" || estado !== "ALL";

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar código, título o archivo..."
        className="w-full sm:w-72 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2"
      />

      <Select value={expedienteId} onValueChange={onExpedienteChange}>
        <SelectTrigger className="h-8 w-full text-xs sm:w-52">
          <SelectValue placeholder="Filtrar expediente" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos los expedientes</SelectItem>
          {expedientes.map((exp) => (
            <SelectItem key={exp.id} value={exp.id}>
              {exp.codigo} — {exp.titulo}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={estado} onValueChange={onEstadoChange}>
        <SelectTrigger className="h-8 w-full text-xs sm:w-32">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos</SelectItem>
          {opciones.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && onReset && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
          onClick={onReset}
        >
          <RotateCcw className="size-3" />
          Limpiar
        </Button>
      )}
    </div>
  );
}
