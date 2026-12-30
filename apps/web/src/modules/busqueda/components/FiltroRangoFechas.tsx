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
}

export function FiltroRangoFechas({
  id,
  label,
  value,
  onChange,
}: FiltroRangoFechasProps) {
  const { desde, hasta } = leerRangoFechas(value) ?? { desde: "", hasta: "" };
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
        onChange={(e) => onChange(escribirRangoFechas(e.target.value, hasta))}
      />
      <Input
        type="date"
        aria-label={`${label}: hasta`}
        title="Hasta"
        className={clase}
        value={hasta}
        onChange={(e) => onChange(escribirRangoFechas(desde, e.target.value))}
      />
    </div>
  );
}
