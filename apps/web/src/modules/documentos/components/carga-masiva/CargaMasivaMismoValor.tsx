import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type CatTipoDocumental,
  DynamicCampoControl,
} from "@/modules/catalogos";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { useNivelesDocumento } from "../../hooks/useNivelesDocumento";
import { contar } from "../../utils/carga-masiva.utils/contar";
import type { BulkColumnDef } from "../../types";

interface Props {
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  selectedCount: number;
  onApply: (col: BulkColumnDef, value: string, soloVacias: boolean) => void;
}

/** Llena un campo en las filas marcadas, sin atajos de teclado. */
export function CargaMasivaMismoValor({
  columns,
  tipos,
  selectedCount,
  onApply,
}: Props) {
  const { opciones: niveles } = useNivelesDocumento();
  const [clave, setClave] = useState("");
  const [valor, setValor] = useState("");
  const [soloVacias, setSoloVacias] = useState(true);

  // El título es propio de cada documento.
  const campos = columns.filter((col) => col.key !== "titulo");
  const col = campos.find((c) => c.key === clave) ?? campos[0];
  if (!col) return null;

  const opciones =
    col.key === "tipoDocumental"
      ? tipos.map((t) => ({
          value: t.codigo,
          label: `${t.codigo} — ${t.nombre}`,
        }))
      : col.key === "confidencialidad"
        ? niveles
        : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold">
        Mismo valor en {contar(selectedCount, "fila")}:
      </span>

      <Select
        value={col.key}
        onValueChange={(v) => {
          setClave(v);
          setValor("");
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Campo a llenar"
          className="w-full bg-background text-xs! sm:w-56"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {campos.map((c) => (
            <SelectItem key={c.key} value={c.key}>
              {c.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="w-full min-w-0 sm:w-64">
        {col.campo ? (
          <DynamicCampoControl
            key={col.key}
            campo={col.campo}
            value={valor}
            onChange={setValor}
            siteId={col.siteId}
            catalogOptionsBySource={col.opciones}
          />
        ) : opciones ? (
          <AuthorityAutocomplete
            key={col.key}
            kind="option"
            className="h-8 text-xs"
            placeholder="Elige un valor..."
            searchPlaceholder="Escribe para buscar..."
            emptyMessage="No hay opciones."
            options={opciones}
            value={valor}
            onChange={setValor}
          />
        ) : (
          <Input
            aria-label={col.label}
            value={valor}
            placeholder="Escribe el valor..."
            onChange={(e) => setValor(e.target.value)}
            className="h-8 bg-background text-xs"
          />
        )}
      </div>

      <label className="flex h-8 cursor-pointer items-center gap-1.5 text-xs">
        <Checkbox
          checked={soloVacias}
          onCheckedChange={(v) => setSoloVacias(v === true)}
        />
        Solo vacías
      </label>

      <Button
        type="button"
        size="sm"
        className="h-8 px-3 text-xs"
        disabled={!valor}
        onClick={() => onApply(col, valor, soloVacias)}
      >
        Aplicar
      </Button>
    </div>
  );
}
