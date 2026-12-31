import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { OrdenArchivosCampo } from "@/modules/documentos/utils/contenido-carpeta.utils";
import { useDocumentosNavStore } from "@/store";

const CAMPOS: { campo: OrdenArchivosCampo; label: string }[] = [
  { campo: "nombre", label: "Nombre" },
  { campo: "fecha", label: "Fecha de modificación" },
  { campo: "tamano", label: "Tamaño" },
  { campo: "estado", label: "Estado" },
];

/** Orden de la cuadrícula; elegir el campo activo invierte el sentido. */
export function OrdenArchivosMenu() {
  const orden = useDocumentosNavStore((state) => state.ordenArchivos);
  const setOrden = useDocumentosNavStore((state) => state.setOrdenArchivos);
  const Flecha = orden.desc ? ArrowDown : ArrowUp;
  const actual = CAMPOS.find(({ campo }) => campo === orden.campo);
  const sentido = orden.desc ? "descendente" : "ascendente";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-1.5 px-3 text-xs"
          aria-label={`Ordenar archivos: ${actual?.label}, ${sentido}`}
        >
          <Flecha className="size-3.5 text-muted-foreground" />
          {actual?.label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {CAMPOS.map(({ campo, label }) => {
          const activo = campo === orden.campo;
          return (
            <DropdownMenuItem
              key={campo}
              className={cn(activo && "font-medium")}
              onClick={() =>
                setOrden({
                  campo,
                  // Las fechas y los tamaños interesan de mayor a menor.
                  desc: activo
                    ? !orden.desc
                    : campo === "fecha" || campo === "tamano",
                })
              }
            >
              {label}
              {activo && <Flecha className="ml-auto size-3.5" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
