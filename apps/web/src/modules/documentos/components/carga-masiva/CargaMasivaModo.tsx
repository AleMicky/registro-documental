import { FileSpreadsheet, TableProperties } from "lucide-react";
import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type ModoRevision,
  useCargaMasivaStore,
} from "@/store/carga-masiva.store";
import type { ColumnaPlantilla } from "../../utils/plantilla-excel/columnas-plantilla";
import { CargaMasivaExcel } from "./CargaMasivaExcel";

interface Props {
  columnas: ColumnaPlantilla[];
  /** Durante el registro solo se muestra la grilla. */
  soloLectura: boolean;
  /** Filtros, a la derecha de las pestañas. */
  filtros: ReactNode;
  /** La revisión en pantalla. */
  children: ReactNode;
}

/** Los datos se completan en la grilla o en Excel, sobre el mismo lote. */
export function CargaMasivaModo({
  columnas,
  soloLectura,
  filtros,
  children,
}: Props) {
  const modo = useCargaMasivaStore((s) => s.modo) ?? "pantalla";
  if (soloLectura) return children;

  return (
    <Tabs
      value={modo}
      onValueChange={(v) =>
        useCargaMasivaStore.setState({ modo: v as ModoRevision })
      }
      className="min-w-0 gap-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <TabsList className="h-8">
          <TabsTrigger value="pantalla" className="text-xs">
            <TableProperties className="size-3.5" />
            Completar en pantalla
          </TabsTrigger>
          <TabsTrigger value="excel" className="text-xs">
            <FileSpreadsheet className="size-3.5" />
            Completar en Excel
          </TabsTrigger>
        </TabsList>
        {modo === "pantalla" && filtros}
      </div>
      <TabsContent value="pantalla" className="min-w-0">
        {children}
      </TabsContent>
      <TabsContent value="excel" className="min-w-0">
        <CargaMasivaExcel columnas={columnas} />
      </TabsContent>
    </Tabs>
  );
}
