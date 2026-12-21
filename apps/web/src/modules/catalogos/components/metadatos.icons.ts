import {
  AlignLeft,
  Calendar,
  DollarSign,
  Hash,
  List,
  ToggleLeft,
  Type,
} from "lucide-react";
import type { MetadatoTipoDato } from "../types/metadatos.types";

export const METADATO_TIPO_DATO_ICONS: Record<MetadatoTipoDato, typeof Type> = {
  TEXTO: Type,
  TEXTAREA: AlignLeft,
  NUMERO: Hash,
  MONEDA: DollarSign,
  FECHA: Calendar,
  BOOLEANO: ToggleLeft,
  SELECCION: List,
};
