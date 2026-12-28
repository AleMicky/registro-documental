import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { CatTipoDocumental } from "@/modules/catalogos";
import {
  type ModoRevision,
  useCargaMasivaStore,
} from "@/store/carga-masiva.store";
import type { BulkColumnDef } from "../../types";
import { CargaMasivaExcel } from "./CargaMasivaExcel";
import { CargaMasivaModoRevision } from "./CargaMasivaModoRevision";

interface Props {
  modo: ModoRevision;
  puedeCambiar: boolean;
  columns: BulkColumnDef[];
  tipos: CatTipoDocumental[];
  /** La revisión en pantalla. */
  children: ReactNode;
}

const elegir = (modo: ModoRevision) => useCargaMasivaStore.setState({ modo });

/** Elección entre completar en Excel o en la grilla. */
export function CargaMasivaModo({
  modo,
  puedeCambiar,
  columns,
  tipos,
  children,
}: Props) {
  if (!modo) return <CargaMasivaModoRevision onElegir={elegir} />;

  return (
    <>
      {puedeCambiar && (
        <Button
          type="button"
          size="sm"
          variant="link"
          className="h-auto p-0 text-xs"
          onClick={() => elegir(null)}
        >
          Cambiar forma de completar
        </Button>
      )}
      {modo === "excel" ? (
        <CargaMasivaExcel columns={columns} tipos={tipos} />
      ) : (
        children
      )}
    </>
  );
}
