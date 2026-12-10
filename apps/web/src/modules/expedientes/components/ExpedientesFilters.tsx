import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EXPEDIENTE_ESTADO_LABELS,
  EXPEDIENTE_ESTADOS,
} from "../schemas/expediente.schema";

interface ExpedientesFiltersProps {
  search: string;
  estado: string;
  onSearchChange: (value: string) => void;
  onEstadoChange: (value: string) => void;
}

export function ExpedientesFilters({
  search,
  estado,
  onSearchChange,
  onEstadoChange,
}: ExpedientesFiltersProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative w-full sm:w-64">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por código o título..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8"
        />
      </div>

      <Select value={estado} onValueChange={onEstadoChange}>
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue placeholder="Filtrar estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos los estados</SelectItem>
          {EXPEDIENTE_ESTADOS.map((item) => (
            <SelectItem key={item} value={item}>
              {EXPEDIENTE_ESTADO_LABELS[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
