import { X } from "lucide-react";
import { SearchInput } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUsuariosTabState } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabState";
import { useUsuariosTabEffects } from "@/modules/seguridad/hooks/usuarios-tab/useUsuariosTabEffects";

interface UsuariosSelectProps {
  search: ReturnType<typeof useUsuariosTabState>["search"];
  setSearch: ReturnType<typeof useUsuariosTabState>["setSearch"];
  setPage: ReturnType<typeof useUsuariosTabState>["setPage"];
  statusFilter: ReturnType<typeof useUsuariosTabState>["statusFilter"];
  setStatusFilter: ReturnType<typeof useUsuariosTabState>["setStatusFilter"];
  hasActiveFilters: ReturnType<
    typeof useUsuariosTabEffects
  >["hasActiveFilters"];
}

export function UsuariosSelect({
  search,
  setSearch,
  setPage,
  statusFilter,
  setStatusFilter,
  hasActiveFilters,
}: UsuariosSelectProps) {
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2">
      <SearchInput
        value={search}
        onChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        placeholder="Buscar usuario, nombre o correo..."
        className="w-full sm:w-64 [&_input]:h-8 [&_input]:text-xs [&_svg]:top-2 [&_svg]:size-3.5"
      />
      <Select
        value={statusFilter}
        onValueChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
      >
        <SelectTrigger className="h-8 w-full text-xs sm:w-38">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos los estados</SelectItem>
          <SelectItem value="ENABLED">Habilitados</SelectItem>
          <SelectItem value="DISABLED">Deshabilitados</SelectItem>
        </SelectContent>
      </Select>
      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-muted-foreground"
          onClick={() => {
            setSearch("");
            setStatusFilter("ALL");
            setPage(1);
          }}
        >
          <X className="mr-1 size-3" />
          Limpiar
        </Button>
      )}
    </div>
  );
}
