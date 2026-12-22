import { Injectable } from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';
import type {
  AlfrescoComment,
  AlfrescoCommentList,
  AlfrescoTag,
  AlfrescoTagList,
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

function defaultPagination(
  count: number,
  skipCount: number,
  maxItems: number,
): AlfrescoPagination {
  return { count, hasMoreItems: false, totalItems: count, skipCount, maxItems };
}

@Injectable()
export class AlfrescoCollaborationService {
  constructor(private readonly http: AlfrescoHttpClient) {}

  async listTags(skipCount = 0, maxItems = 100): Promise<AlfrescoTagList> {
    const url = this.http.buildUrl(this.http.coreApiBaseUrl, '/tags', {
      skipCount,
      maxItems,
      include: 'count',
    });
    const res = await this.http.requestJson<ListWrapper<AlfrescoTag>>(url);
    const items = (res.list?.entries ?? []).map((e) => e.entry);
    return {
      items,
      pagination:
        res.list?.pagination ??
        defaultPagination(items.length, skipCount, maxItems),
    };
  }

  async updateTag(tagId: string, tag: string): Promise<AlfrescoTag> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/tags/${encodeURIComponent(tagId)}`,
    );
    const res = await this.http.requestJson<EntryWrapper<AlfrescoTag>>(url, {
      method: 'PUT',
      body: JSON.stringify({ tag: tag.trim() }),
    });
    return res.entry;
  }

  async listNodeTags(nodeId: string): Promise<AlfrescoTagList> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/tags`,
      { maxItems: 100 },
    );
    const res = await this.http.requestJson<ListWrapper<AlfrescoTag>>(url);
    const items = (res.list?.entries ?? []).map((e) => e.entry);
    return {
      items,
      pagination:
        res.list?.pagination ?? defaultPagination(items.length, 0, 100),
    };
  }

  async addNodeTag(nodeId: string, tag: string): Promise<AlfrescoTag> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/tags`,
    );
    const res = await this.http.requestJson<EntryWrapper<AlfrescoTag>>(url, {
      method: 'POST',
      body: JSON.stringify({ tag: tag.trim() }),
    });
    return res.entry;
  }

  async removeNodeTag(nodeId: string, tagId: string): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/tags/${encodeURIComponent(tagId)}`,
    );
    await this.http.requestVoid(url, { method: 'DELETE' });
  }

  async listNodeComments(
    nodeId: string,
    skipCount = 0,
    maxItems = 50,
  ): Promise<AlfrescoCommentList> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/comments`,
      { skipCount, maxItems },
    );
    const res = await this.http.requestJson<ListWrapper<AlfrescoComment>>(url);
    const items = (res.list?.entries ?? []).map((e) => e.entry);
    return {
      items,
      pagination:
        res.list?.pagination ??
        defaultPagination(items.length, skipCount, maxItems),
    };
  }

  async addNodeComment(
    nodeId: string,
    content: string,
  ): Promise<AlfrescoComment> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/comments`,
    );
    const res = await this.http.requestJson<EntryWrapper<AlfrescoComment>>(
      url,
      {
        method: 'POST',
        body: JSON.stringify({ content: content.trim() }),
      },
    );
    return res.entry;
  }

  async updateNodeComment(
    nodeId: string,
    commentId: string,
    content: string,
  ): Promise<AlfrescoComment> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/comments/${encodeURIComponent(commentId)}`,
    );
    const res = await this.http.requestJson<EntryWrapper<AlfrescoComment>>(
      url,
      {
        method: 'PUT',
        body: JSON.stringify({ content: content.trim() }),
      },
    );
    return res.entry;
  }

  async deleteNodeComment(nodeId: string, commentId: string): Promise<void> {
    const url = this.http.buildUrl(
      this.http.coreApiBaseUrl,
      `/nodes/${encodeURIComponent(nodeId)}/comments/${encodeURIComponent(commentId)}`,
    );
    await this.http.requestVoid(url, { method: 'DELETE' });
  }
}
