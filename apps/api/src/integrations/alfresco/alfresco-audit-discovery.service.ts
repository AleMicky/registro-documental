import { Injectable } from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';
import type {
  AlfrescoAuditApp,
  AlfrescoAuditEntry,
  AlfrescoAuditEntryList,
  AlfrescoDiscoveryInfo,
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

interface DiscoveryResponse {
  entry?: {
    repository?: AlfrescoDiscoveryInfo;
  };
}

@Injectable()
export class AlfrescoAuditDiscoveryService {
  constructor(private readonly http: AlfrescoHttpClient) {}

  async getDiscoveryInfo(): Promise<AlfrescoDiscoveryInfo | null> {
    const res = await this.http.requestJson<DiscoveryResponse>(
      this.http.discoveryUrl,
    );
    const repo = res.entry?.repository;
    if (!repo) return null;
    return {
      ...repo,
      modules: repo.modules ?? [],
    };
  }

  async listAuditApplications(): Promise<AlfrescoAuditApp[]> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      '/audit-applications',
      { maxItems: 100 },
    );
    const res =
      await this.http.requestJson<ListWrapper<AlfrescoAuditApp>>(url);
    return (res.list?.entries ?? []).map((e) => e.entry);
  }

  async updateAuditApplication(
    appId: string,
    isEnabled: boolean,
  ): Promise<AlfrescoAuditApp> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/audit-applications/${encodeURIComponent(appId)}`,
    );
    const res = await this.http.requestJson<EntryWrapper<AlfrescoAuditApp>>(
      url,
      {
        method: 'PUT',
        body: JSON.stringify({ isEnabled }),
      },
    );
    return res.entry;
  }

  async listAuditEntries(
    appId: string,
    options: { skipCount?: number; maxItems?: number; where?: string } = {},
  ): Promise<AlfrescoAuditEntryList> {
    const skipCount = options.skipCount ?? 0;
    const maxItems = options.maxItems ?? 50;
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/audit-applications/${encodeURIComponent(appId)}/audit-entries`,
      {
        skipCount,
        maxItems,
        include: 'values',
        orderBy: 'createdAt DESC',
        where: options.where,
      },
    );
    const res =
      await this.http.requestJson<ListWrapper<AlfrescoAuditEntry>>(url);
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
}
