export interface CampoOpcionPadre {
  opcionId: string;
  campoClave: string;
  codigo: string;
}

export interface CampoOpcionItem {
  id: string;
  campoId: string;
  siteId: string | null;
  codigo: string;
  valor: string;
  atributos: Record<string, string>;
  padres: CampoOpcionPadre[];
}

export interface CampoAtributoItem {
  id: string;
  campoId: string;
  etiqueta: string;
  tipo: "TEXTO" | "NUMERO";
}

export interface CampoOpcionesResponse {
  opciones: CampoOpcionItem[];
  atributos: CampoAtributoItem[];
}

export interface SaveCampoOpcionPayload {
  campoId: string;
  siteId?: string | null;
  codigo: string;
  valor: string;
  atributos: Array<{ atributoId: string; valor: string }>;
  padres: string[];
}
