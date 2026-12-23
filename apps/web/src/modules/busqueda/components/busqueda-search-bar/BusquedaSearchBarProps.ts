import { type UseFormReturn } from "react-hook-form";
import type { CatTipoDocumental } from "@/modules/catalogos";
import { type BuscarDocumentosFormValues } from "@/modules/documentos";
import type { Expediente } from "@/modules/expedientes";

export interface BusquedaSearchBarProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  catalogTipos: CatTipoDocumental[];
  expedientes: Expediente[];
  isFetching: boolean;
  hasAnyInput: boolean;
  onSubmit: (values: BuscarDocumentosFormValues) => void;
  onReset: () => void;
}
