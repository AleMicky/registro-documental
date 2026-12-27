import type {
  AlfrescoNode,
  AlfrescoNodeList,
  CreateFolderParams,
  ListChildrenOptions,
  UpdateNodeParams,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
} from './alfresco-api.types';

export class AlfrescoNodesApi extends AlfrescoApiBase {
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
        include: options.includePermissions
          ? 'path,properties,permissions'
          : 'path,properties',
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
    if (params.aspectNames?.length) {
      body.aspectNames = params.aspectNames;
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

  async moveNode(
    nodeId: string,
    targetParentId: string,
    name?: string,
  ): Promise<AlfrescoNode> {
    const cleanNodeId = this.resolveNodeId(nodeId);
    const cleanTargetId = this.resolveNodeId(targetParentId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(cleanNodeId)}/move`,
      { include: 'path,properties' },
    );

    const body: Record<string, unknown> = {
      targetParentId: cleanTargetId,
    };
    if (name?.trim()) {
      body.name = name.trim();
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
}
