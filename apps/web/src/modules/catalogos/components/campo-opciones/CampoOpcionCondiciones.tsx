import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AuthorityAutocomplete } from "@/modules/repositorio/components/AuthorityAutocomplete";
import { useCamposDocumentoQuery } from "../../hooks/useCamposDocumento";
import { useTiposDocumentalesQuery } from "../../hooks/useTiposDocumentales";
import type { CampoOpcionItem } from "../../types/campo-opciones.types";

interface CampoOpcionCondicionesProps {
  campoId: string;
  siteId: string | null;
  todasOpciones: CampoOpcionItem[];
  value: string[];
  onChange: (value: string[]) => void;
}

export function CampoOpcionCondiciones({
  campoId,
  siteId,
  todasOpciones,
  value,
  onChange,
}: CampoOpcionCondicionesProps) {
  const campos = useCamposDocumentoQuery(true, true, undefined, siteId || undefined)
    .data ?? [];
  const tipos =
    useTiposDocumentalesQuery(true, true, siteId || undefined).data ?? [];
  const etiqueta = (opcion: CampoOpcionItem) =>
    `${campos.find((c) => c.id === opcion.campoId)?.etiqueta ?? "Campo"}: ${opcion.codigo} — ${opcion.valor}`;
  // Una opción global solo puede depender de padres globales.
  const delSitio = (padre: { siteId?: string | null }) =>
    !padre.siteId || padre.siteId === siteId;
  const padres = [
    ...tipos.filter(delSitio).map((t) => ({
      value: t.id,
      label: `Tipo documental: ${t.codigo} — ${t.nombre}`,
    })),
    ...todasOpciones
      .filter(
        (o) =>
          o.campoId !== campoId &&
          delSitio(o) &&
          campos.some((c) => c.id === o.campoId && c.ambito === "DOCUMENTO"),
      )
      .map((o) => ({ value: o.id, label: etiqueta(o) })),
  ];

  // Las condiciones solo se aplican en formularios de documento.
  if (campos.find((c) => c.id === campoId)?.ambito !== "DOCUMENTO") return null;

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium">Mostrar solo si se elige</p>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {padres
            .filter((p) => value.includes(p.value))
            .map((p) => (
              <Badge key={p.value} variant="secondary" className="gap-1">
                {p.label}
                <button
                  type="button"
                  aria-label={`Quitar condición ${p.label}`}
                  onClick={() => onChange(value.filter((id) => id !== p.value))}
                  className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                >
                  <X className="size-2.5" />
                </button>
              </Badge>
            ))}
        </div>
      )}
      <AuthorityAutocomplete
        kind="option"
        className="h-9 text-sm"
        options={padres.filter((p) => !value.includes(p.value))}
        value=""
        onChange={(id) => id && onChange([...value, id])}
        placeholder="Siempre visible. Agregar condición..."
        emptyMessage="No hay valores de los que depender."
      />
    </div>
  );
}
