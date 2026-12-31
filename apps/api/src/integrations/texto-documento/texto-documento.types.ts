export interface ArchivoLocal {
  path: string;
  mimetype: string;
}

export interface TextoExtraido {
  texto: string;
  /** true = se intentó leer con OCR y puede tener errores. */
  ocr: boolean;
}
