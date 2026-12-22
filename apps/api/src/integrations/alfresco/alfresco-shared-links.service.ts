import { Injectable } from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';
import type {
  AlfrescoSharedLink,
  AlfrescoSharedLinkList,
} from './types/alfresco-extended.types';
import type { AlfrescoPagination } from './types/alfresco.types';

interface EntryWrapper<T> {
  entry: T;
}

interface ListWrapper<T> {
  list: {
    pagination?: AlfrescoPagination;
    entries: Array<{ entry: T }>;
  };
}

@Injectable()
export class AlfrescoSharedLinksService {
  constructor(private readonly http: AlfrescoHttpClient) {}

  async listSharedLinks(
    skipCount = 0,
    maxItems = 50,
  ): Promise<AlfrescoSharedLinkList> {
    const url = this.http.buildUrl(this.http.coreApiBaseUrl, '/shared-links', {
      skipCount,
      maxItems,
      include: 'allowableOperations',
    });
    const res =
      await this.http.requestJson<ListWrapper<AlfrescoSharedLink>>(url);
    const items = (res.list?.entries ?? []).map((e) => e.entry);
    return {
      items,
      pagination: res.list?.pagination ?? {
        count: items.length,
        hasMoreItems: false,
        totalItems: items.length,
        skipCount,
        maxItems,
      },
    };
  }

  async createSharedLink(
    nodeId: string,
    expiresAt?: string,
  ): Promise<AlfrescoSharedLink> {
    const url = this.http.buildUrl(this.http.coreApiBaseUrl, '/shared-links');
    const body: Record<string, unknown> = { nodeId };
    if (expiresAt?.trim()) {
      body.expiresAt = expiresAt.trim();
    }
    const res = await this.http.requestJson<EntryWrapper<AlfrescoSharedLink>>(
      url,
      { method: 'POST', body: JSON.stringify(body) },
    );
    return res.entry;
  }

  async deleteSharedLink(sharedId: string): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/shared-links/${encodeURIComponent(sharedId)}`,
    );
    await this.http.requestVoid(url, { method: 'DELETE' });
  }
}
