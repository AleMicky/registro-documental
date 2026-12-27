import { X } from "lucide-react";
import { useState } from "react";
import { ErrorAlert } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api";
import { useBuscarDocumentosQuery } from "../../hooks/useDocumentosBusqueda";
import type { Documento } from "../../types/documento.types";

interface DocumentoDestinoFieldProps {
  documentoId: string;
  value: string;
  onChange: (destinoId: string) => void;
}

const etiqueta = (doc: Documento) =>
  doc.codigo ? `${doc.codigo} · ${doc.titulo}` : doc.titulo;

export function DocumentoDestinoField({
  documentoId,
  value,
  onChange,
}: DocumentoDestinoFieldProps) {
  const [texto, setTexto] = useState("");
  const [elegido, setElegido] = useState<Documento | null>(null);
  const q = useDebouncedValue(texto.trim(), 300);
  const busqueda = useBuscarDocumentosQuery({ q, limit: 8 }, q.length >= 2);

  if (value && elegido?.id === value) {
    return (
      <div className="flex h-8 min-w-0 items-center justify-between gap-2 rounded-md border px-2.5 text-xs">
        <span className="truncate" title={etiqueta(elegido)}>
          {etiqueta(elegido)}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6 shrink-0"
          aria-label="Cambiar documento"
          onClick={() => onChange("")}
        >
          <X className="size-3.5" />
        </Button>
      </div>
    );
  }

  const resultados = (busqueda.data?.items ?? []).flatMap((item) =>
    item.documento && item.documento.id !== documentoId ? [item.documento] : [],
  );

  return (
    <div className="space-y-1">
      <Input
        id="relacion-destino"
        className="h-8 text-xs"
        placeholder="Buscar por código o título (mínimo 2 letras)"
        value={texto}
        onChange={(event) => setTexto(event.target.value)}
      />
      {busqueda.isError && (
        <ErrorAlert message={getApiErrorMessage(busqueda.error)} />
      )}
      {q.length >= 2 && busqueda.data && (
        <ul className="max-h-40 overflow-y-auto rounded-md border">
          {resultados.map((doc) => (
            <li key={doc.id}>
              <button
                type="button"
                className="w-full px-2.5 py-1.5 text-left text-xs whitespace-normal hover:bg-muted"
                onClick={() => {
                  setElegido(doc);
                  onChange(doc.id);
                }}
              >
                {etiqueta(doc)}
              </button>
            </li>
          ))}
          {resultados.length === 0 && (
            <li className="px-2.5 py-1.5 text-xs text-muted-foreground">
              Sin coincidencias.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
