import { Download, Upload } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { usePlantillaExcel } from "../../hooks/carga-masiva/usePlantillaExcel";
import type { BulkColumnDef } from "../../types";

export function CargaMasivaExcel({
  columns,
  tipos,
}: {
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const { descargar, importar, avisos, ocupado } = usePlantillaExcel(
    columns,
    tipos,
  );

  return (
    <div className="space-y-3 rounded-lg border border-border/80 bg-card p-4">
      <p className="text-xs text-muted-foreground">
        1. Descarga la plantilla. 2. Llena los datos (* obligatorio; en verde se
        elige de una lista) sin cambiar los nombres de archivo. 3. Súbela aquí. Tu carga queda preguardada en
        este navegador: puedes salir y volver después.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 text-xs"
          disabled={ocupado}
          onClick={descargar}
        >
          <Download className="size-3.5" />
          Descargar plantilla
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          disabled={ocupado}
          onClick={() => input.current?.click()}
        >
          <Upload className="size-3.5" />
          Subir Excel llenado
        </Button>
        <input
          ref={input}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = "";
            if (archivo) void importar(archivo);
          }}
        />
      </div>
      {avisos.length > 0 && (
        <ul className="max-h-40 list-disc overflow-auto pl-4 text-xs text-destructive">
          {avisos.map((aviso, i) => (
            <li key={`${i}-${aviso}`}>{aviso}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
