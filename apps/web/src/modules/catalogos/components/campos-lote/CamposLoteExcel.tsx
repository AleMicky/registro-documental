import { Download, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import type { CampoLoteFila } from "../../schemas/campos-lote.schema";
import {
  generarPlantillaCampos,
  leerExcelCampos,
  type SeccionOpcion,
} from "../../utils/excel-campos";

interface CamposLoteExcelProps {
  secciones: SeccionOpcion[];
  disabled: boolean;
  onImportar: (filas: CampoLoteFila[]) => void;
}

export function CamposLoteExcel({
  secciones,
  disabled,
  onImportar,
}: CamposLoteExcelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [avisos, setAvisos] = useState<string[]>([]);

  const descargar = async () => {
    try {
      const url = URL.createObjectURL(await generarPlantillaCampos(secciones));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "plantilla-campos.xlsx";
      enlace.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("No se pudo generar la plantilla");
    }
  };

  const importar = async (archivo: File) => {
    setLeyendo(true);
    setAvisos([]);
    try {
      const resultado = await leerExcelCampos(archivo, secciones);
      if (resultado.filas.length === 0) {
        toast.error("El Excel no tiene nombres de campos");
        return;
      }
      onImportar(resultado.filas);
      setAvisos(resultado.avisos);
      toast.success(
        `${resultado.filas.length} campo(s) cargados`,
        "Revíselos y pulse Crear.",
      );
    } catch {
      toast.error("No se pudo leer el archivo", "Debe ser un Excel .xlsx.");
    } finally {
      setLeyendo(false);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 text-xs"
          disabled={disabled || leyendo}
          onClick={() => inputRef.current?.click()}
        >
          {leyendo ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Upload className="size-3.5" />
          )}
          Importar Excel
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 gap-1.5 text-xs"
          disabled={disabled}
          onClick={() => void descargar()}
        >
          <Download className="size-3.5" />
          Descargar plantilla
        </Button>
        <input
          ref={inputRef}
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
        <ul className="max-h-20 overflow-y-auto text-xs text-amber-700 dark:text-amber-400">
          {avisos.map((aviso) => (
            <li key={aviso}>{aviso}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
