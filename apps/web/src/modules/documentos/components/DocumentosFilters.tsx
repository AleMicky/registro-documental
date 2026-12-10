import { SearchInput } from "@/components/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Expediente } from "@/modules/expedientes";
import {
  DOCUMENTO_ESTADO_LABELS,
  DOCUMENTO_ESTADOS,
} from "../schemas/documento.schema";

interface DocumentosFiltersProps {
  search: string;
  expedienteId: string;
  estado: string;
  expedientes: Expediente[];
  onSearchChange: (value: string) => void;
  onExpedienteChange: (value: string) => void;
  onEstadoChange: (value: string) => void;
}

export function DocumentosFilters({
  search,
  expedienteId,
  estado,
  expedientes,
  onSearchChange,
  onExpedienteChange,
  onEstadoChange,
}: DocumentosFiltersProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar código, título o archivo..."
        className="sm:w-56"
      />

      <Select value={expedienteId} onValueChange={onExpedienteChange}>
        <SelectTrigger className="w-full sm:w-52">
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
        <SelectTrigger className="w-full sm:w-36">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos</SelectItem>
          {DOCUMENTO_ESTADOS.map((item) => (
            <SelectItem key={item} value={item}>
              {DOCUMENTO_ESTADO_LABELS[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
