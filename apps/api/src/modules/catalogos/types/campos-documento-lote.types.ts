import type { CampoDocumentoWithSync } from '../services/campos-documento.service';

export interface CampoLoteError {
  /** Posición del campo en la petición. */
  indice: number;
  etiqueta: string;
  mensaje: string;
}

export interface CamposLoteResult {
  creados: Array<
    CampoDocumentoWithSync & {
      indice: number;
      /** El campo quedó creado; estas opciones no. */
      opcionesConError: string[];
    }
  >;
  errores: CampoLoteError[];
}
