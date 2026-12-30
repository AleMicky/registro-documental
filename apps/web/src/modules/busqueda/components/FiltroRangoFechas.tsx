import { Input } from "@/components/ui/input";
import {
  escribirRangoFechas,
  leerRangoFechas,
} from "@/modules/documentos/utils/rango-fechas";

interface FiltroRangoFechasProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Cuando la fecha está completa o se borró. */
  onCompletar: () => void;
}

export function FiltroRangoFechas({
  id,
  label,
  value,
  onChange,
  onCompletar,
}: FiltroRangoFechasProps) {
  const { desde, hasta } = leerRangoFechas(value) ?? { desde: "", hasta: "" };
  const cambiar = (nuevoDesde: string, nuevoHasta: string) => {
    onChange(escribirRangoFechas(nuevoDesde, nuevoHasta));
    // Al teclear el año, el navegador emite antes 0002, 0020, 0202…
    const completas = [nuevoDesde, nuevoHasta].every((f) => !f || f >= "1000");
    if (completas) onCompletar();
  };
  const clase = "h-9 min-w-0 bg-background px-2 text-xs md:text-xs";

  return (
    <div className="grid grid-cols-2 gap-1.5">
      <Input
        id={id}
        type="date"
        aria-label={`${label}: desde`}
        title="Desde"
        className={clase}
        value={desde}
        onChange={(e) => cambiar(e.target.value, hasta)}
      />
      <Input
        type="date"
        aria-label={`${label}: hasta`}
        title="Hasta"
        className={clase}
        value={hasta}
        onChange={(e) => cambiar(desde, e.target.value)}
      />
    </div>
  );
}
