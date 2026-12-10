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
import type {
  AlfrescoHealthStatus,
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoPagination,
  AlfrescoVersion,
  AlfrescoVersionList,
  CreateFolderParams,
  DownloadedContent,
  ListChildrenOptions,
  SearchNodesOptions,
  UpdateContentOptions,
  UpdateNodeParams,
  UploadDocumentParams,
} from './types/alfresco.types';

interface AlfrescoEntryResponse<T> {
  entry: T;
}

interface AlfrescoListResponse<T> {
  list: {
    pagination: AlfrescoPagination;
    entries: Array<{ entry: T }>;
  };
}

interface AlfrescoErrorResponse {
  error?: {
    errorKey?: string;
    statusCode?: number;
    briefSummary?: string;
    descriptionURL?: string;
  };
}

@Injectable()
export class AlfrescoService {
  private readonly logger = new Logger(AlfrescoService.name);
  private readonly alfrescoConfig: AlfrescoConfig;
  private readonly coreApiBaseUrl: string;
  private readonly searchApiBaseUrl: string;
  private readonly authHeader: string;

  constructor(private readonly configService: ConfigService) {
    this.alfrescoConfig = buildAlfrescoConfig(this.configService);
    this.coreApiBaseUrl = `${this.alfrescoConfig.baseUrl}/alfresco/api/-default-/public/alfresco/versions/1`;
    this.searchApiBaseUrl = `${this.alfrescoConfig.baseUrl}/alfresco/api/-default-/public/search/versions/1`;

    const credentials = Buffer.from(
      `${this.alfrescoConfig.username}:${this.alfrescoConfig.password}`,
      'utf-8',
    ).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  async checkHealth(): Promise<AlfrescoHealthStatus> {
    const url = `${this.coreApiBaseUrl}/probes/-ready-`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(Math.min(this.alfrescoConfig.timeoutMs, 5000)),
      });

      if (!response.ok) {
        return {
          status: 'down',
          url: this.alfrescoConfig.baseUrl,
          message: `Alfresco respondió con estado HTTP ${response.status}.`,
        };
      }

      const payload = (await response
        .json()
        .catch(() => null)) as AlfrescoEntryResponse<{ message?: string }> | null;

      return {
        status: 'up',
        url: this.alfrescoConfig.baseUrl,
        message: payload?.entry?.message ?? 'Repositorio Alfresco disponible.',
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo conectar con Alfresco.';
      this.logger.warn(`Health check de Alfresco fallido: ${message}`);

      return {
        status: 'down',
        url: this.alfrescoConfig.baseUrl,
        message,
      };
    }
  }

  async getNode(nodeId: string): Promise<AlfrescoNode> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(`/nodes/${encodeURIComponent(targetId)}`, {
      include: 'path,properties',
    });

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      { method: 'GET' },
    );

    return data.entry;
  }

  async listChildren(
    parentId?: string,
    options: ListChildrenOptions = {},
  ): Promise<AlfrescoNodeList> {
    const targetId = this.resolveNodeId(parentId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/children`,
      {
        include: 'path,properties',
        skipCount: options.skipCount ?? 0,
        maxItems: options.maxItems ?? 50,
        relativePath: options.relativePath,
        where: options.where,
      },
    );

    const data = await this.requestJson<AlfrescoListResponse<AlfrescoNode>>(
      url,
      { method: 'GET' },
    );

    return {
      items: data.list.entries.map((item) => item.entry),
      pagination: data.list.pagination,
    };
  }

  async createFolder(params: CreateFolderParams): Promise<AlfrescoNode> {
    const targetId = this.resolveNodeId(params.parentId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/children`,
      {
        autoRename: params.autoRename ?? false,
        include: 'path,properties',
      },
    );

    const properties: Record<string, unknown> = {
      ...params.properties,
    };
    if (params.title !== undefined) {
      properties['cm:title'] = params.title;
    }
    if (params.description !== undefined) {
      properties['cm:description'] = params.description;
    }

    const body: Record<string, unknown> = {
      name: params.name.trim(),
      nodeType: 'cm:folder',
    };

    if (params.relativePath) {
      body.relativePath = params.relativePath;
    }
    if (Object.keys(properties).length > 0) {
      body.properties = properties;
    }

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );

    return data.entry;
  }

  async uploadDocument(params: UploadDocumentParams): Promise<AlfrescoNode> {
    const targetId = this.resolveNodeId(params.parentId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/children`,
      {
        autoRename: params.autoRename ?? true,
        include: 'path,properties',
      },
    );

    const fileName = (params.name ?? params.originalName).trim();
    const mimeType = params.mimeType || 'application/octet-stream';

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(params.buffer)], { type: mimeType });
    formData.append('filedata', blob, fileName);
    formData.append('name', fileName);
    formData.append('nodeType', 'cm:content');

    if (params.relativePath) {
      formData.append('relativePath', params.relativePath);
    }
    if (params.overwrite !== undefined) {
      formData.append('overwrite', String(params.overwrite));
    }
    if (params.majorVersion !== undefined) {
      formData.append('majorVersion', String(params.majorVersion));
    }
    if (params.comment) {
      formData.append('comment', params.comment);
    }
    if (params.title) {
      formData.append('cm:title', params.title);
    }
    if (params.description) {
      formData.append('cm:description', params.description);
    }
    if (params.properties) {
      for (const [key, value] of Object.entries(params.properties)) {
        if (value !== undefined && value !== null) {
          const serialized =
            typeof value === 'object'
              ? JSON.stringify(value)
              : String(value as string | number | boolean);
          formData.append(key, serialized);
        }
      }
    }

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      {
        method: 'POST',
        body: formData,
      },
    );

    return data.entry;
  }

  async downloadContent(
    nodeId: string,
    attachment = true,
  ): Promise<DownloadedContent> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/content`,
      {
        attachment,
      },
    );

    const response = await this.executeFetch(url, {
      method: 'GET',
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (!response.ok) {
      await this.throwMappedError(response);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType =
      response.headers.get('content-type') || 'application/octet-stream';
    const contentDisposition = response.headers.get('content-disposition');
    const contentLengthHeader = response.headers.get('content-length');
    const parsedLength = contentLengthHeader
      ? Number(contentLengthHeader)
      : buffer.length;

    return {
      buffer,
      contentType,
      fileName: this.extractFileName(contentDisposition),
      contentLength: Number.isFinite(parsedLength)
        ? parsedLength
        : buffer.length,
    };
  }

  async updateNode(
    nodeId: string,
    params: UpdateNodeParams,
  ): Promise<AlfrescoNode> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(`/nodes/${encodeURIComponent(targetId)}`, {
      include: 'path,properties',
    });

    const properties: Record<string, unknown> = {
      ...params.properties,
    };
    if (params.title !== undefined) {
      properties['cm:title'] = params.title;
    }
    if (params.description !== undefined) {
      properties['cm:description'] = params.description;
    }

    const body: Record<string, unknown> = {};
    if (params.name !== undefined) {
      body.name = params.name.trim();
    }
    if (Object.keys(properties).length > 0) {
      body.properties = properties;
    }

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );

    return data.entry;
  }

  async updateContent(
    nodeId: string,
    buffer: Buffer,
    options: UpdateContentOptions = {},
  ): Promise<AlfrescoNode> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/content`,
      {
        majorVersion: options.majorVersion ?? false,
        comment: options.comment,
        name: options.name,
        include: 'path,properties',
      },
    );

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      {
        method: 'PUT',
        headers: {
          'Content-Type': options.mimeType || 'application/octet-stream',
        },
        body: new Uint8Array(buffer),
      },
    );

    return data.entry;
  }

  async listVersions(nodeId: string): Promise<AlfrescoVersionList> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/versions`,
    );

    const data = await this.requestJson<AlfrescoListResponse<AlfrescoVersion>>(
      url,
      { method: 'GET' },
    );

    return {
      items: data.list.entries.map((item) => item.entry),
      pagination: data.list.pagination,
    };
  }

  async deleteNode(nodeId: string, permanent = false): Promise<void> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(`/nodes/${encodeURIComponent(targetId)}`, {
      permanent,
    });

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async searchNodes(options: SearchNodesOptions): Promise<AlfrescoNodeList> {
    const url = `${this.searchApiBaseUrl}/search`;

    const payload = {
      query: {
        query: options.query.trim(),
        language: 'afts',
      },
      include: ['path', 'properties'],
      paging: {
        skipCount: options.skipCount ?? 0,
        maxItems: options.maxItems ?? 25,
      },
    };

    const data = await this.requestJson<AlfrescoListResponse<AlfrescoNode>>(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    );

    return {
      items: data.list.entries.map((item) => item.entry),
      pagination: data.list.pagination,
    };
  }

  private resolveNodeId(nodeId?: string): string {
    const trimmed = nodeId?.trim();
    if (!trimmed || trimmed === 'root') {
      return this.alfrescoConfig.rootNodeId;
    }
    return trimmed;
  }

  private buildCoreUrl(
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

  private async requestJson<T>(url: string, init: RequestInit): Promise<T> {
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

  private async executeFetch(
    url: string,
    init: RequestInit,
  ): Promise<Response> {
    try {
      return await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(this.alfrescoConfig.timeoutMs),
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
          'Ya existe un nodo con el mismo nombre en la ubicación indicada.',
        );
      default:
        throw new BadGatewayException(detail);
    }
  }

  private extractFileName(contentDisposition: string | null): string | undefined {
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
}
