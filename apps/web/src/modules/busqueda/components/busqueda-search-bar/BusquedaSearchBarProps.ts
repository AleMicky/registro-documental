import { type UseFormReturn } from "react-hook-form";
import { type BuscarDocumentosFormValues } from "@/modules/documentos";
import type { BusquedaOpciones } from "../../hooks/useBusquedaOpciones";

export interface BusquedaSearchBarProps {
  form: UseFormReturn<BuscarDocumentosFormValues>;
  opciones: BusquedaOpciones;
  filtrosActivos: number;
  isFetching: boolean;
  hasSearched: boolean;
  onSubmit: (values: BuscarDocumentosFormValues) => void;
  onReset: () => void;
}
