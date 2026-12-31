export type ValorSugerido = string | string[] | number | boolean;

export interface SugerenciasMetadatos {
  /** Por clave de campo; solo lo que la IA encontró. */
  valores: Record<string, ValorSugerido>;
  modelo: string;
  ocr: boolean;
  recortado: boolean;
}

export interface EstadoIa {
  habilitada: boolean;
}

export interface SugerirMetadatosPayload {
  file: File;
  parentFolderId?: string;
  expedienteId?: string;
  signal?: AbortSignal;
}
