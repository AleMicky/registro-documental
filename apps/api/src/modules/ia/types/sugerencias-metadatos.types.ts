export type ValorSugerido = string | string[] | number | boolean;

export interface OpcionCampo {
  codigo: string;
  nombre: string;
  /** Condiciones: cada campo referido debe tener uno de estos códigos. */
  padres: { campoClave: string; codigo: string }[];
}

/** Campo de la ficha que la IA puede proponer. */
export interface CampoSugerible {
  clave: string;
  etiqueta: string;
  descripcion: string | null;
  tipoControl: string;
  /** Solo en campos de selección. */
  opciones?: OpcionCampo[];
}

export interface SugerenciasMetadatos {
  /** Por clave de campo; solo lo que la IA encontró y pasó la validación. */
  valores: Record<string, ValorSugerido>;
  modelo: string;
  /** El texto viene de OCR: conviene revisarlo con más cuidado. */
  ocr: boolean;
  /** La IA no leyó el documento completo. */
  recortado: boolean;
}
