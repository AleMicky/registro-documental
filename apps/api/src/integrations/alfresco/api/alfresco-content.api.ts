import type {
  AlfrescoNode,
  AlfrescoVersion,
  AlfrescoVersionList,
  DownloadedContent,
  UpdateContentOptions,
  UploadDocumentParams,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
} from './alfresco-api.types';

export class AlfrescoContentApi extends AlfrescoApiBase {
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

  async downloadVersionContent(
    nodeId: string,
    versionId: string,
    attachment = true,
  ): Promise<DownloadedContent> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}/versions/${encodeURIComponent(versionId)}/content`,
      { attachment },
    );

    const response = await this.executeFetch(url, {
      method: 'GET',
      headers: { Authorization: this.authHeader },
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
}
