import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildAlfrescoConfig, type AlfrescoConfig } from '../../config';
import type { DownloadedContent } from './types/alfresco.types';

interface AlfrescoErrorResponse {
  error?: {
    errorKey?: string;
    statusCode?: number;
    briefSummary?: string;
  };
}

@Injectable()
export class AlfrescoHttpClient {
  private readonly logger = new Logger(AlfrescoHttpClient.name);
  readonly config: AlfrescoConfig;
  readonly coreApiBaseUrl: string;
  readonly searchApiBaseUrl: string;
  readonly cmmApiBaseUrl: string;
  readonly discoveryUrl: string;
  private readonly authHeader: string;

  constructor(private readonly configService: ConfigService) {
    this.config = buildAlfrescoConfig(this.configService);
    this.coreApiBaseUrl = `${this.config.baseUrl}/alfresco/api/-default-/public/alfresco/versions/1`;
    this.searchApiBaseUrl = `${this.config.baseUrl}/alfresco/api/-default-/public/search/versions/1`;
    this.cmmApiBaseUrl = `${this.config.baseUrl}/alfresco/api/-default-/private/alfresco/versions/1/cmm`;
    this.discoveryUrl = `${this.config.baseUrl}/alfresco/api/discovery`;

    const credentials = Buffer.from(
      `${this.config.username}:${this.config.password}`,
      'utf-8',
    ).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  buildUrl(
    baseUrl: string,
    path: string,
    query?: Record<string, string | number | boolean | undefined | null>,
  ): string {
    const url = new URL(`${baseUrl}${path}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  async requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', this.authHeader);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await this.executeFetch(url, { ...init, headers });
    if (!response.ok) {
      await this.throwMappedError(response);
    }

    return (await response.json()) as T;
  }

  async requestVoid(url: string, init: RequestInit = {}): Promise<void> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', this.authHeader);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await this.executeFetch(url, { ...init, headers });
    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async requestBinary(url: string): Promise<DownloadedContent> {
    const headers = new Headers({ Authorization: this.authHeader });
    const response = await this.executeFetch(url, { method: 'GET', headers });
    if (!response.ok) {
      await this.throwMappedError(response);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType =
      response.headers.get('content-type') || 'application/octet-stream';
    const contentLengthHeader = response.headers.get('content-length');
    const contentLength = contentLengthHeader
      ? Number.parseInt(contentLengthHeader, 10)
      : buffer.length;

    return {
      buffer,
      contentType,
      fileName: this.extractFileName(response.headers.get('content-disposition')),
      contentLength: Number.isNaN(contentLength) ? buffer.length : contentLength,
    };
  }

  private async executeFetch(
    url: string,
    init: RequestInit,
  ): Promise<Response> {
    try {
      return await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error de conexión con Alfresco (${url}): ${detail}`);
      throw new ServiceUnavailableException(
        'No se pudo conectar con el repositorio documental (Alfresco).',
      );
    }
  }

  private async throwMappedError(response: Response): Promise<never> {
    const errorPayload = (await response
      .json()
      .catch(() => null)) as AlfrescoErrorResponse | null;
    const detail =
      errorPayload?.error?.briefSummary ||
      errorPayload?.error?.errorKey ||
      `Error HTTP ${response.status} en Alfresco.`;

    switch (response.status) {
      case 400:
        throw new BadRequestException(detail);
      case 401:
        throw new UnauthorizedException(
          'Credenciales inválidas para acceder a Alfresco.',
        );
      case 403:
        throw new ForbiddenException(
          'No cuenta con permisos suficientes en Alfresco para esta operación.',
        );
      case 404:
        throw new NotFoundException(
          'El nodo o recurso solicitado no existe en Alfresco.',
        );
      case 409:
        throw new ConflictException(
          'Conflicto al ejecutar la operación en Alfresco (recurso ya existe o está bloqueado).',
        );
      default:
        throw new BadGatewayException(detail);
    }
  }

  private extractFileName(disposition: string | null): string | undefined {
    if (!disposition) return undefined;
    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1].trim());
      } catch {
        return utf8Match[1].trim();
      }
    }
    const asciiMatch = /filename="?([^";]+)"?/i.exec(disposition);
    return asciiMatch?.[1]?.trim();
  }
}
