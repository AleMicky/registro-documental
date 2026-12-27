import { getMembershipCache } from './alfresco-membership.cache';
import type { DownloadedContent } from '../types/alfresco.types';
import {
  fetchHeadersWithTimeout,
  fetchWithTimeout,
  toDownloadStream,
} from '../alfresco-download.util';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildAlfrescoConfig,
  buildKeycloakAdminConfig,
  type AlfrescoConfig,
} from '../../../config';
import type { AlfrescoUserContext } from '../types/alfresco.types';
import { AlfrescoErrorResponse } from './alfresco-api.types';

export class AlfrescoApiBase {
  protected readonly logger = new Logger('AlfrescoService');
  protected readonly alfrescoConfig: AlfrescoConfig;
  protected readonly adminRoles: Set<string>;
  protected readonly coreApiBaseUrl: string;
  protected readonly searchApiBaseUrl: string;
  protected readonly authHeader: string;

  constructor(protected readonly configService: ConfigService) {
    this.alfrescoConfig = buildAlfrescoConfig(this.configService);
    const keycloakAdminConfig = buildKeycloakAdminConfig(this.configService);
    this.adminRoles = new Set(keycloakAdminConfig.adminRoles);
    this.coreApiBaseUrl = `${this.alfrescoConfig.baseUrl}/alfresco/api/-default-/public/alfresco/versions/1`;
    this.searchApiBaseUrl = `${this.alfrescoConfig.baseUrl}/alfresco/api/-default-/public/search/versions/1`;

    const credentials = Buffer.from(
      `${this.alfrescoConfig.username}:${this.alfrescoConfig.password}`,
      'utf-8',
    ).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  isAppAdmin(user?: AlfrescoUserContext | null): boolean {
    if (!user) return false;
    return (user.roles ?? []).some((role) => this.adminRoles.has(role));
  }

  extractSiteIdFromPath(path?: string | null): string | null {
    if (!path) return null;
    const match = /\/Sites\/([^/]+)/i.exec(path);
    return match?.[1] ?? null;
  }

  resolveNodeId(nodeId?: string): string {
    const trimmed = nodeId?.trim();
    if (!trimmed || trimmed === 'root') {
      return this.alfrescoConfig.rootNodeId;
    }
    return trimmed;
  }

  buildCoreUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): string {
    const url = new URL(`${this.coreApiBaseUrl}${path}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }

    return url.toString();
  }

  async requestJson<T>(url: string, init: RequestInit): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', this.authHeader);
    headers.set('Accept', 'application/json');

    const response = await this.executeFetch(url, {
      ...init,
      headers,
    });

    if (!response.ok) {
      await this.throwMappedError(response);
    }

    return (await response.json()) as T;
  }

  /** GET de sitios, grupos o roles con caché de pocos segundos. */
  requestMembership<T>(url: string): Promise<T> {
    return getMembershipCache(this.configService).obtener(url, () =>
      this.requestJson<T>(url, { method: 'GET' }),
    );
  }

  async requestDownload(url: string): Promise<DownloadedContent> {
    const response = await this.executeFetch(
      url,
      { method: 'GET', headers: { Authorization: this.authHeader } },
      fetchHeadersWithTimeout,
    );
    if (!response.ok) {
      await this.throwMappedError(response);
    }

    return {
      ...toDownloadStream(response),
      fileName: this.extractFileName(
        response.headers.get('content-disposition'),
      ),
    };
  }

  async executeFetch(
    url: string,
    init: RequestInit,
    send: typeof fetchHeadersWithTimeout = fetchWithTimeout,
  ): Promise<Response> {
    const cache = getMembershipCache(this.configService);
    cache.invalidarSiEscribe(url, init.method);
    try {
      const response = await send(url, init, this.alfrescoConfig.timeoutMs);
      // Otra vez al terminar: una lectura simultánea pudo guardar lo anterior.
      cache.invalidarSiEscribe(url, init.method);
      return response;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error de conexión con Alfresco (${url}): ${detail}`);
      throw new ServiceUnavailableException(
        'No se pudo conectar con el repositorio documental (Alfresco).',
      );
    }
  }

  async throwMappedError(response: Response): Promise<never> {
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
          'Ya existe un nodo con el mismo nombre en la ubicación indicada.',
        );
      default:
        throw new BadGatewayException(detail);
    }
  }

  extractFileName(contentDisposition: string | null): string | undefined {
    if (!contentDisposition) return undefined;

    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1].trim());
      } catch {
        return utf8Match[1].trim();
      }
    }

    const asciiMatch = /filename="?([^";]+)"?/i.exec(contentDisposition);
    return asciiMatch?.[1]?.trim();
  }

  toAlfrescoGroupId(nameOrId: string): string {
    const trimmed = nameOrId.trim();
    if (!trimmed) {
      return 'GROUP_SIN_NOMBRE';
    }

    const withoutPrefix = trimmed.startsWith('GROUP_')
      ? trimmed.slice('GROUP_'.length)
      : trimmed;

    const normalized = withoutPrefix
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '');

    if (!normalized) {
      return 'GROUP_GRUPO';
    }

    return trimmed.startsWith('GROUP_')
      ? `GROUP_${normalized}`
      : `GROUP_${normalized.toUpperCase()}`;
  }

  buildShareDocumentUrl(nodeId: string, siteId?: string | null): string {
    const cleanNodeId = encodeURIComponent(nodeId.trim());
    const cleanSiteId = siteId?.trim();
    if (cleanSiteId) {
      return `${this.alfrescoConfig.shareUrl}/page/site/${encodeURIComponent(cleanSiteId)}/document-details?nodeRef=workspace://SpacesStore/${cleanNodeId}`;
    }
    return `${this.alfrescoConfig.shareUrl}/page/document-details?nodeRef=workspace://SpacesStore/${cleanNodeId}`;
  }
}
