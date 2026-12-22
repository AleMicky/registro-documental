import { Injectable } from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';
import type {
  AlfrescoDownloadStatus,
  AlfrescoLockLifetime,
  AlfrescoLockType,
  AlfrescoRendition,
} from './types/alfresco-extended.types';
import type {
  AlfrescoDeletedNode,
  AlfrescoNode,
  AlfrescoVersion,
  DownloadedContent,
} from './types/alfresco.types';

interface EntryWrapper<T> {
  entry: T;
}

interface ListWrapper<T> {
  list: {
    entries: Array<{ entry: T }>;
  };
}

@Injectable()
export class AlfrescoNodesExtendedService {
  constructor(private readonly http: AlfrescoHttpClient) {}

  async copyNode(
    nodeId: string,
    targetParentId: string,
    name?: string,
  ): Promise<AlfrescoNode> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/copy`,
      { include: 'path,properties,aspectNames,isLocked' },
    );
    const body: Record<string, unknown> = { targetParentId };
    if (name?.trim()) body.name = name.trim();

    const response = await this.http.requestJson<EntryWrapper<AlfrescoNode>>(
      url,
      { method: 'POST', body: JSON.stringify(body) },
    );
    return response.entry;
  }

  async lockNode(
    nodeId: string,
    params: {
      timeToExpire?: number;
      type?: AlfrescoLockType;
      lifetime?: AlfrescoLockLifetime;
    } = {},
  ): Promise<AlfrescoNode> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/lock`,
      { include: 'isLocked,path,properties,aspectNames' },
    );
    const body: Record<string, unknown> = {
      type: params.type ?? 'ALLOW_OWNER_CHANGES',
      lifetime: params.lifetime ?? 'PERSISTENT',
    };
    if (params.timeToExpire !== undefined) {
      body.timeToExpire = params.timeToExpire;
    }

    const response = await this.http.requestJson<EntryWrapper<AlfrescoNode>>(
      url,
      { method: 'POST', body: JSON.stringify(body) },
    );
    return response.entry;
  }

  async unlockNode(nodeId: string): Promise<AlfrescoNode> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/unlock`,
      { include: 'isLocked,path,properties,aspectNames' },
    );
    const response = await this.http.requestJson<EntryWrapper<AlfrescoNode>>(
      url,
      { method: 'POST' },
    );
    return response.entry;
  }

  async revertVersion(
    nodeId: string,
    versionId: string,
    params: { majorVersion?: boolean; comment?: string } = {},
  ): Promise<AlfrescoVersion> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/versions/${encodeURIComponent(versionId)}/revert`,
    );
    const response = await this.http.requestJson<EntryWrapper<AlfrescoVersion>>(
      url,
      {
        method: 'POST',
        body: JSON.stringify({
          majorVersion: params.majorVersion ?? true,
          comment: params.comment?.trim() || undefined,
        }),
      },
    );
    return response.entry;
  }

  async deleteVersion(nodeId: string, versionId: string): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/versions/${encodeURIComponent(versionId)}`,
    );
    await this.http.requestVoid(url, { method: 'DELETE' });
  }

  async listRenditions(nodeId: string): Promise<AlfrescoRendition[]> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/renditions`,
    );
    const response =
      await this.http.requestJson<ListWrapper<AlfrescoRendition>>(url);
    return (response.list?.entries ?? []).map((item) => item.entry);
  }

  async createRendition(nodeId: string, renditionId: string): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/renditions`,
    );
    await this.http.requestVoid(url, {
      method: 'POST',
      body: JSON.stringify({ id: renditionId }),
    });
  }

  async downloadRenditionContent(
    nodeId: string,
    renditionId: string,
    attachment = false,
  ): Promise<DownloadedContent> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/renditions/${encodeURIComponent(renditionId)}/content`,
      { attachment },
    );
    return this.http.requestBinary(url);
  }

  async createDownloadZip(nodeIds: string[]): Promise<AlfrescoDownloadStatus> {
    const url = this.http.buildUrl(this.http.coreApiBaseUrl, '/downloads');
    const response = await this.http.requestJson<
      EntryWrapper<AlfrescoDownloadStatus>
    >(url, {
      method: 'POST',
      body: JSON.stringify({ nodeIds }),
    });
    return response.entry;
  }

  async getDownloadStatus(downloadId: string): Promise<AlfrescoDownloadStatus> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/downloads/${encodeURIComponent(downloadId)}`,
    );
    const response =
      await this.http.requestJson<EntryWrapper<AlfrescoDownloadStatus>>(url);
    return response.entry;
  }

  async getDeletedNode(nodeId: string): Promise<AlfrescoDeletedNode> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/deleted-nodes/${encodeURIComponent(nodeId)}`,
      { include: 'path,properties' },
    );
    const response =
      await this.http.requestJson<EntryWrapper<AlfrescoDeletedNode>>(url);
    return response.entry;
  }

  async restoreDeletedNodeToTarget(
    nodeId: string,
    targetParentId?: string,
  ): Promise<AlfrescoNode> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/deleted-nodes/${encodeURIComponent(nodeId)}/restore`,
      { include: 'path,properties' },
    );
    const body = targetParentId?.trim()
      ? JSON.stringify({
          targetParentId: targetParentId.trim(),
          assocType: 'cm:contains',
        })
      : undefined;
    const response = await this.http.requestJson<EntryWrapper<AlfrescoNode>>(
      url,
      { method: 'POST', body },
    );
    return response.entry;
  }
}
