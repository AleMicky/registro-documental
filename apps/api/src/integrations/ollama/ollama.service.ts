import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildOllamaConfig, type OllamaConfig } from '../../config';
import type { GenerarJsonParams, OllamaChatResponse } from './ollama.types';

@Injectable()
export class OllamaService {
  private readonly logger = new Logger(OllamaService.name);
  private readonly config: OllamaConfig;

  constructor(configService: ConfigService) {
    this.config = buildOllamaConfig(configService);
  }

  /** Respuesta del modelo como objeto JSON con la forma de `esquema`. */
  async generarJson(
    params: GenerarJsonParams,
  ): Promise<Record<string, unknown>> {
    const respuesta = await this.chat(params);
    try {
      return JSON.parse(respuesta.message?.content ?? '') as Record<
        string,
        unknown
      >;
    } catch {
      // Sin el contenido: puede llevar datos del documento.
      this.logger.warn(
        `Respuesta de ${params.modelo} no es JSON (fin: ${respuesta.done_reason}).`,
      );
      throw new BadGatewayException(
        'La IA local devolvió una respuesta incompleta. Intente de nuevo.',
      );
    }
  }

  private async chat(params: GenerarJsonParams): Promise<OllamaChatResponse> {
    let response: Response;
    try {
      response = await fetch(`${this.config.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: params.modelo,
          stream: false,
          think: false,
          format: params.esquema,
          options: {
            temperature: 0,
            num_ctx: params.contexto,
            num_predict: params.maxTokens,
          },
          messages: [
            { role: 'system', content: params.instrucciones },
            { role: 'user', content: params.mensaje },
          ],
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
      if (response.ok) return (await response.json()) as OllamaChatResponse;
    } catch (error) {
      const detalle = error instanceof Error ? error.message : String(error);
      this.logger.error(`Sin respuesta de Ollama: ${detalle}`);
      throw new ServiceUnavailableException(
        'La IA local no está disponible o tardó demasiado.',
      );
    }

    const detalle = await response.text().catch(() => '');
    this.logger.error(`Ollama ${response.status}: ${detalle.slice(0, 300)}`);
    if (response.status === 404) {
      throw new ServiceUnavailableException(
        `El modelo "${params.modelo}" no está instalado en la IA local.`,
      );
    }
    throw new BadGatewayException('La IA local respondió con un error.');
  }
}
