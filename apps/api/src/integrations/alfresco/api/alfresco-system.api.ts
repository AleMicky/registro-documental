import type {
  AlfrescoDeletedNode,
  AlfrescoDeletedNodeList,
  AlfrescoHealthStatus,
  AlfrescoNode,
  AlfrescoNodeList,
  SearchNodesOptions,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
} from './alfresco-api.types';

export class AlfrescoSystemApi extends AlfrescoApiBase {
  async checkHealth(): Promise<AlfrescoHealthStatus> {
    const url = `${this.coreApiBaseUrl}/probes/-ready-`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(
          Math.min(this.alfrescoConfig.timeoutMs, 5000),
        ),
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
        .catch(() => null)) as AlfrescoEntryResponse<{
        message?: string;
      }> | null;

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

  async searchNodes(options: SearchNodesOptions): Promise<AlfrescoNodeList> {
    const url = `${this.searchApiBaseUrl}/search`;

    const payload = {
      query: {
        query: options.query.trim(),
        language: 'afts',
      },
      filterQueries: options.filterQueries?.map((query) => ({ query })),
      include: ['path', 'properties'],
      highlight: options.highlight,
      sort: options.orden && [
        {
          type: 'FIELD',
          field: options.orden.campo,
          ascending: options.orden.ascendente,
        },
      ],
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

  async listDeletedNodes(
    options: { skipCount?: number; maxItems?: number } = {},
  ): Promise<AlfrescoDeletedNodeList> {
    const url = this.buildCoreUrl('/deleted-nodes', {
      include: 'path,properties',
      skipCount: options.skipCount ?? 0,
      maxItems: options.maxItems ?? 50,
    });

    const data = await this.requestJson<
      AlfrescoListResponse<AlfrescoDeletedNode>
    >(url, { method: 'GET' });

    return {
      items: data.list.entries.map((item) => item.entry),
      pagination: data.list.pagination,
    };
  }

  async restoreDeletedNode(nodeId: string): Promise<AlfrescoNode> {
    const cleanId = nodeId.trim();
    const url = this.buildCoreUrl(
      `/deleted-nodes/${encodeURIComponent(cleanId)}/restore`,
    );

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      { method: 'POST' },
    );

    return data.entry;
  }

  async purgeDeletedNode(nodeId: string): Promise<void> {
    const cleanId = nodeId.trim();
    const url = this.buildCoreUrl(
      `/deleted-nodes/${encodeURIComponent(cleanId)}`,
    );

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: { Authorization: this.authHeader },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }
}
