import { SearchInput } from "@/components/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VistaToggle } from "@/modules/documentos/components/VistaToggle";
import { OrdenArchivosMenu } from "@/modules/documentos/components/contenido-carpeta/OrdenArchivosMenu";
import type { ContenidoCarpetaState } from "@/modules/documentos/hooks/folder-documentos-table/useContenidoCarpeta";
import { FILTRO_TODOS } from "@/modules/documentos/utils/documentos-filtros.utils";

export function ContenidoCarpetaToolbar({
  contenido,
}: {
  contenido: ContenidoCarpetaState;
}) {
  const { query, setQuery, selects, layout, files } = contenido;

  return (
    <div className="flex flex-wrap items-center gap-2 px-3 pt-3 pb-1">
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Buscar en esta carpeta..."
        className="sm:w-72"
      />
      {selects.map(({ key, label, todos, value, options, onChange }) => (
        <div key={key} className="min-w-0 flex-1 sm:w-44 sm:flex-none">
          <Select value={value} onValueChange={onChange}>
            <SelectTrigger
              className="w-full"
              aria-label={`Filtrar por ${label.toLowerCase()}`}
            >
              <SelectValue />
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
      <div className="ml-auto flex items-center gap-2">
        {layout === "grid" && files.length > 1 && <OrdenArchivosMenu />}
        <VistaToggle />
      </div>
    </div>
  );
}
