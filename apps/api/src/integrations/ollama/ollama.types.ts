export interface GenerarJsonParams {
  modelo: string;
  instrucciones: string;
  mensaje: string;
  /** JSON Schema que Ollama impone a la respuesta. */
  esquema: Record<string, unknown>;
  /** Tokens de contexto: entrada más respuesta. */
  contexto: number;
  maxTokens: number;
}

export interface OllamaChatResponse {
  message?: { content?: string };
  done_reason?: string;
}
