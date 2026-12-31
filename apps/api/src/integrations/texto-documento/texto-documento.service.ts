import { openAsBlob } from 'node:fs';
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildTextoDocumentoConfig,
  type TextoDocumentoConfig,
} from '../../config';
import type { ArchivoLocal, TextoExtraido } from './texto-documento.types';

const PDF = 'application/pdf';
const TEXTO = 'text/plain';
/** Con menos letras se considera escaneado. */
const MINIMO_LETRAS = 50;

const tieneTexto = (texto: string) =>
  (texto.match(/\p{L}/gu)?.length ?? 0) >= MINIMO_LETRAS;

/** Texto de un archivo con los motores de transformación de Alfresco. */
@Injectable()
export class TextoDocumentoService {
  private readonly logger = new Logger(TextoDocumentoService.name);
  private readonly config: TextoDocumentoConfig;

  constructor(configService: ConfigService) {
    this.config = buildTextoDocumentoConfig(configService);
  }

  /** `texto` vacío si el archivo no tiene texto legible. */
  async extraer(archivo: ArchivoLocal): Promise<TextoExtraido> {
    const contenido = await openAsBlob(archivo.path, {
      type: archivo.mimetype,
    });
    const texto = await this.aTexto(contenido, archivo.mimetype);
    if (tieneTexto(texto)) return { texto, ocr: false };
    if (archivo.mimetype !== PDF || !this.config.ocrUrl) {
      return { texto: '', ocr: false };
    }

    const conOcr = await this.transformar(
      this.config.ocrUrl,
      contenido,
      { origen: PDF, destino: PDF, extension: 'pdf' },
      this.config.ocrTimeoutMs,
    );
    const leido = conOcr ? await this.aTexto(await conOcr.blob(), PDF) : '';
    return { texto: tieneTexto(leido) ? leido : '', ocr: true };
  }

  private async aTexto(contenido: Blob, origen: string): Promise<string> {
    const respuesta = await this.transformar(
      this.config.transformUrl,
      contenido,
      { origen, destino: TEXTO, extension: 'txt' },
      this.config.timeoutMs,
    );
    return respuesta ? (await respuesta.text()).trim() : '';
  }

  /** null si el motor no admite el archivo. */
  private async transformar(
    url: string,
    contenido: Blob,
    tipos: { origen: string; destino: string; extension: string },
    timeoutMs: number,
  ): Promise<Response | null> {
    const form = new FormData();
    form.append('file', contenido, 'documento');
    form.append('sourceMimetype', tipos.origen);
    form.append('targetMimetype', tipos.destino);
    form.append('targetExtension', tipos.extension);

    let respuesta: Response;
    try {
      respuesta = await fetch(`${url}/transform`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const detalle = error instanceof Error ? error.message : String(error);
      this.logger.error(`Sin respuesta de ${url}: ${detalle}`);
      throw new ServiceUnavailableException(
        'El lector de documentos no está disponible o tardó demasiado.',
      );
    }
    if (respuesta.ok) return respuesta;
    this.logger.warn(
      `${url} no convirtió ${tipos.origen} a ${tipos.destino} (${respuesta.status}).`,
    );
    return null;
  }
}
