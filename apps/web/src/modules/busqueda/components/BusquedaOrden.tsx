import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { OrdenBusqueda } from "@/modules/documentos";

const ETIQUETAS: Record<OrdenBusqueda, string> = {
  relevancia: "Más relevantes",
  recientes: "Modificados recientemente",
  antiguos: "Modificados hace más tiempo",
  titulo: "Título (A-Z)",
};

interface BusquedaOrdenProps {
  orden: OrdenBusqueda;
  /** Sin texto no hay relevancia que comparar. */
  conTexto: boolean;
  onChange: (orden: OrdenBusqueda) => void;
}

export function BusquedaOrden({
  orden,
  conTexto,
  onChange,
}: BusquedaOrdenProps) {
  const opciones = (Object.keys(ETIQUETAS) as OrdenBusqueda[]).filter(
    (o) => conTexto || o !== "relevancia",
  );
  return (
    <Select
      value={!conTexto && orden === "relevancia" ? "recientes" : orden}
      onValueChange={(valor) => onChange(valor as OrdenBusqueda)}
    >
      <SelectTrigger
        size="sm"
        aria-label="Ordenar resultados"
        className="w-full min-w-0 text-xs! sm:w-56"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {opciones.map((o) => (
          <SelectItem key={o} value={o} className="text-xs!">
            {ETIQUETAS[o]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
