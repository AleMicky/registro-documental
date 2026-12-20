import { randomBytes } from 'node:crypto';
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
  AlfrescoEnsureGroupInput,
  AlfrescoFolderPermissions,
  AlfrescoGroup,
  AlfrescoGroupList,
  AlfrescoHealthStatus,
  AlfrescoNode,
  AlfrescoNodeList,
  AlfrescoPagination,
  AlfrescoPerson,
  AlfrescoPersonList,
  AlfrescoSiteRole,
  AlfrescoSyncUserInput,
  AlfrescoUpdateUserInput,
  AlfrescoUserSite,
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

interface AlfrescoSiteRoleEntry {
  id: string;
  guid?: string;
  role: AlfrescoSiteRole;
  site: {
    id: string;
    guid?: string;
    title: string;
    description?: string;
    visibility: string;
    role?: AlfrescoSiteRole;
  };
}

interface AlfrescoSiteContainerEntry {
  id: string;
  folderId: string;
}

interface AlfrescoGroupEntry {
  id: string;
  displayName?: string;
  isRoot?: boolean;
  parentIds?: string[];
  zones?: string[];
}

const WRITE_PERMISSIONS = new Set([
  'Coordinator',
  'Collaborator',
  'Contributor',
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
  'All',
  'Write',
  'CreateChildren',
]);

const WRITE_SITE_ROLES = new Set([
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
]);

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

  buildShareDocumentUrl(nodeId: string, siteId?: string | null): string {
    const cleanNodeId = encodeURIComponent(nodeId.trim());
    const cleanSiteId = siteId?.trim();
    if (cleanSiteId) {
      return `${this.alfrescoConfig.shareUrl}/page/site/${encodeURIComponent(cleanSiteId)}/document-details?nodeRef=workspace://SpacesStore/${cleanNodeId}`;
    }
    return `${this.alfrescoConfig.shareUrl}/page/document-details?nodeRef=workspace://SpacesStore/${cleanNodeId}`;
  }

  async listPeople(
    options: { skipCount?: number; maxItems?: number } = {},
  ): Promise<AlfrescoPersonList> {
    const url = this.buildCoreUrl('/people', {
      skipCount: options.skipCount ?? 0,
      maxItems: options.maxItems ?? 100,
    });

    const data = await this.requestJson<AlfrescoListResponse<AlfrescoPerson>>(
      url,
      { method: 'GET' },
    );

    return {
      items: data.list.entries.map((item) => item.entry),
      pagination: data.list.pagination,
    };
  }

  async listAllPeople(pageSize = 100): Promise<AlfrescoPerson[]> {
    const results: AlfrescoPerson[] = [];
    let skipCount = 0;

    for (let page = 0; page < 50; page += 1) {
      const response = await this.listPeople({
        skipCount,
        maxItems: pageSize,
      });
      results.push(...response.items);

      if (!response.pagination.hasMoreItems || response.items.length === 0) {
        break;
      }
      skipCount += response.items.length;
    }

    return results;
  }

  async getPerson(personId: string): Promise<AlfrescoPerson> {
    const username = personId.trim();
    const url = this.buildCoreUrl(`/people/${encodeURIComponent(username)}`);
    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoPerson>>(
      url,
      { method: 'GET' },
    );
    return data.entry;
  }

  async ensureUserExists(
    user: AlfrescoSyncUserInput,
  ): Promise<{ personId: string; created: boolean }> {
    const username = user.username.trim();
    if (!username) {
      return { personId: '', created: false };
    }

    const personUrl = this.buildCoreUrl(
      `/people/${encodeURIComponent(username)}`,
    );

    try {
      const existing = await this.requestJson<
        AlfrescoEntryResponse<{ id: string }>
      >(personUrl, { method: 'GET' });
      return { personId: existing.entry.id || username, created: false };
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
    }

    const split = this.splitDisplayName(user.name, username);
    const firstName = user.firstName?.trim() || split.firstName;
    const lastName =
      user.lastName !== undefined ? user.lastName.trim() : split.lastName;
    const email = user.email?.trim() || `${username}@endeandina.local`;
    const password = user.password?.trim() || randomBytes(24).toString('base64url');

    const createBody: Record<string, unknown> = {
      id: username,
      firstName,
      email,
      password,
      enabled: user.enabled ?? true,
    };
    if (lastName) {
      createBody.lastName = lastName;
    }

    try {
      const created = await this.requestJson<
        AlfrescoEntryResponse<{ id: string }>
      >(this.buildCoreUrl('/people'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createBody),
      });

      this.logger.log(
        `Usuario "${username}" aprovisionado automáticamente en Alfresco desde Keycloak.`,
      );
      return { personId: created.entry.id || username, created: true };
    } catch (error) {
      if (error instanceof ConflictException) {
        return { personId: username, created: false };
      }
      throw error;
    }
  }

  async updateUser(
    username: string,
    params: AlfrescoUpdateUserInput,
  ): Promise<{ personId: string; updated: boolean; created: boolean }> {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      return { personId: '', updated: false, created: false };
    }

    const body: Record<string, unknown> = {};
    if (params.firstName !== undefined) {
      body.firstName = params.firstName.trim() || cleanUsername;
    }
    if (params.lastName !== undefined) {
      body.lastName = params.lastName.trim();
    }
    if (params.email !== undefined) {
      body.email = params.email.trim() || `${cleanUsername}@endeandina.local`;
    }
    if (params.enabled !== undefined) {
      body.enabled = params.enabled;
    }
    if (params.password !== undefined && params.password.trim()) {
      body.password = params.password;
    }

    if (Object.keys(body).length === 0) {
      return { personId: cleanUsername, updated: false, created: false };
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(cleanUsername)}`,
    );

    try {
      const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoPerson>>(
        url,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
      );
      return {
        personId: data.entry.id || cleanUsername,
        updated: true,
        created: false,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        if (params.createIfMissing !== false && params.enabled !== false) {
          const ensured = await this.ensureUserExists({
            username: cleanUsername,
            firstName: params.firstName,
            lastName: params.lastName,
            name: params.name,
            email: params.email,
            enabled: params.enabled ?? true,
            password: params.password,
          });
          return {
            personId: ensured.personId,
            updated: !ensured.created,
            created: ensured.created,
          };
        }
        return { personId: cleanUsername, updated: false, created: false };
      }
      throw error;
    }
  }

  async deactivateUser(
    username: string,
  ): Promise<{ personId: string; deactivated: boolean }> {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      return { personId: '', deactivated: false };
    }

    const result = await this.updateUser(cleanUsername, {
      enabled: false,
      createIfMissing: false,
    });

    if (result.updated) {
      this.logger.log(
        `Usuario "${cleanUsername}" deshabilitado (baja) en Alfresco.`,
      );
    }

    return {
      personId: cleanUsername,
      deactivated: result.updated,
    };
  }

  async listUserGroups(personId: string): Promise<AlfrescoGroup[]> {
    const cleanPersonId = personId.trim();
    if (!cleanPersonId) {
      return [];
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(cleanPersonId)}/groups`,
      { maxItems: 200 },
    );

    try {
      const data = await this.requestJson<
        AlfrescoListResponse<AlfrescoGroupEntry>
      >(url, { method: 'GET' });
      return data.list.entries.map((item) => ({
        id: item.entry.id,
        displayName: item.entry.displayName || item.entry.id.replace(/^GROUP_/, ''),
        isRoot: item.entry.isRoot,
        parentIds: item.entry.parentIds,
        zones: item.entry.zones,
      }));
    } catch (error) {
      if (error instanceof NotFoundException) {
        return [];
      }
      throw error;
    }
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

  async listGroups(
    options: { skipCount?: number; maxItems?: number; where?: string } = {},
  ): Promise<AlfrescoGroupList> {
    const url = this.buildCoreUrl('/groups', {
      skipCount: options.skipCount ?? 0,
      maxItems: options.maxItems ?? 100,
      where: options.where,
    });

    const data = await this.requestJson<
      AlfrescoListResponse<AlfrescoGroupEntry>
    >(url, { method: 'GET' });

    return {
      items: data.list.entries.map((item) => ({
        id: item.entry.id,
        displayName:
          item.entry.displayName || item.entry.id.replace(/^GROUP_/, ''),
        isRoot: item.entry.isRoot,
        parentIds: item.entry.parentIds,
        zones: item.entry.zones,
      })),
      pagination: data.list.pagination,
    };
  }

  async ensureGroupExists(
    input: AlfrescoEnsureGroupInput,
  ): Promise<{ id: string; displayName: string; created: boolean }> {
    const displayName = input.displayName.trim();
    const groupId = this.toAlfrescoGroupId(input.id || displayName);
    const parentGroupId = input.parentGroupId
      ? this.toAlfrescoGroupId(input.parentGroupId)
      : undefined;

    let created = false;
    const getUrl = this.buildCoreUrl(`/groups/${encodeURIComponent(groupId)}`);

    try {
      await this.requestJson<AlfrescoEntryResponse<AlfrescoGroupEntry>>(getUrl, {
        method: 'GET',
      });
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }

      try {
        await this.requestJson<AlfrescoEntryResponse<AlfrescoGroupEntry>>(
          this.buildCoreUrl('/groups'),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              id: groupId,
              displayName: displayName || groupId.replace(/^GROUP_/, ''),
            }),
          },
        );
        created = true;
        this.logger.log(
          `Grupo "${groupId}" (${displayName}) creado en Alfresco.`,
        );
      } catch (createError) {
        if (!(createError instanceof ConflictException)) {
          throw createError;
        }
      }
    }

    if (parentGroupId && parentGroupId !== groupId) {
      await this.addGroupMember(parentGroupId, groupId, 'GROUP');
    }

    return {
      id: groupId,
      displayName: displayName || groupId.replace(/^GROUP_/, ''),
      created,
    };
  }

  async updateGroup(
    groupIdOrName: string,
    displayName: string,
  ): Promise<{ id: string; displayName: string }> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const cleanDisplayName = displayName.trim();
    const url = this.buildCoreUrl(`/groups/${encodeURIComponent(groupId)}`);

    try {
      const data = await this.requestJson<
        AlfrescoEntryResponse<AlfrescoGroupEntry>
      >(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          displayName: cleanDisplayName,
        }),
      });

      return {
        id: data.entry.id || groupId,
        displayName: data.entry.displayName || cleanDisplayName,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        const created = await this.ensureGroupExists({
          id: groupId,
          displayName: cleanDisplayName,
        });
        return { id: created.id, displayName: created.displayName };
      }
      throw error;
    }
  }

  async deleteGroup(groupIdOrName: string, cascade = true): Promise<void> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const url = this.buildCoreUrl(`/groups/${encodeURIComponent(groupId)}`, {
      cascade,
    });

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async addGroupMember(
    groupIdOrName: string,
    memberId: string,
    memberType: 'PERSON' | 'GROUP' = 'PERSON',
  ): Promise<void> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const cleanMemberId =
      memberType === 'GROUP'
        ? this.toAlfrescoGroupId(memberId)
        : memberId.trim();

    if (!cleanMemberId) return;

    const url = this.buildCoreUrl(
      `/groups/${encodeURIComponent(groupId)}/members`,
    );

    try {
      await this.requestJson<AlfrescoEntryResponse<{ id: string }>>(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: cleanMemberId,
          memberType,
        }),
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        return;
      }
      throw error;
    }
  }

  async removeGroupMember(
    groupIdOrName: string,
    memberId: string,
  ): Promise<void> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const cleanMemberId = memberId.trim();
    if (!cleanMemberId) return;

    const url = this.buildCoreUrl(
      `/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(cleanMemberId)}`,
    );

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async listUserSites(
    personOrUser: string | AlfrescoSyncUserInput,
  ): Promise<AlfrescoUserSite[]> {
    let trimmedPersonId =
      typeof personOrUser === 'string'
        ? personOrUser.trim()
        : personOrUser.username.trim();

    if (!trimmedPersonId) {
      return [];
    }

    if (typeof personOrUser !== 'string') {
      const synced = await this.ensureUserExists(personOrUser);
      trimmedPersonId = synced.personId || trimmedPersonId;
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(trimmedPersonId)}/sites`,
      { maxItems: 100 },
    );

    let data: AlfrescoListResponse<AlfrescoSiteRoleEntry>;
    try {
      data = await this.requestJson<AlfrescoListResponse<AlfrescoSiteRoleEntry>>(
        url,
        { method: 'GET' },
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        this.logger.warn(
          `El usuario "${trimmedPersonId}" no existe en Alfresco al consultar sus sitios.`,
        );
        return [];
      }
      throw error;
    }

    const rawSites = data.list.entries.map((item) => item.entry);
    const resolved = await Promise.all(
      rawSites.map(async (membership): Promise<AlfrescoUserSite> => {
        const siteId = membership.site?.id || membership.id;
        const documentLibraryId = await this.getSiteDocumentLibraryId(siteId);

        return {
          id: siteId,
          guid: membership.site?.guid || membership.guid,
          title: membership.site?.title || siteId,
          description: membership.site?.description,
          visibility: membership.site?.visibility || 'PRIVATE',
          role: membership.role || membership.site?.role || 'SiteConsumer',
          documentLibraryId,
        };
      }),
    );

    return resolved.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  }

  async checkUserFolderPermissions(
    folderId: string,
    personId: string,
    siteId?: string,
  ): Promise<AlfrescoFolderPermissions> {
    const targetId = this.resolveNodeId(folderId);
    const trimmedPersonId = personId.trim();

    const nodeUrl = this.buildCoreUrl(`/nodes/${encodeURIComponent(targetId)}`, {
      include: 'path,properties,permissions,allowableOperations',
    });
    const nodeData = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      nodeUrl,
      { method: 'GET' },
    );
    const node = nodeData.entry;

    const folderPath = node.path?.name
      ? `${node.path.name}/${node.name}`
      : node.name;
    const resolvedSiteId =
      siteId?.trim() || this.extractSiteIdFromPath(folderPath);

    if (!node.isFolder) {
      return {
        folderId: node.id,
        folderName: node.name,
        folderPath,
        siteId: resolvedSiteId,
        siteRole: null,
        username: trimmedPersonId,
        canUpload: false,
        reason: 'El nodo seleccionado no es una carpeta.',
      };
    }

    const [userGroups, siteRole] = await Promise.all([
      this.getUserGroupIds(trimmedPersonId),
      resolvedSiteId
        ? this.getUserSiteRole(trimmedPersonId, resolvedSiteId)
        : Promise.resolve(null),
    ]);

    const authorities = new Set<string>([
      trimmedPersonId,
      'GROUP_EVERYONE',
      ...userGroups,
    ]);

    if (
      trimmedPersonId.toLowerCase() === 'admin' ||
      authorities.has('GROUP_ALFRESCO_ADMINISTRATORS')
    ) {
      return {
        folderId: node.id,
        folderName: node.name,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: true,
        reason: 'Cuenta con permisos de administrador en Alfresco.',
      };
    }

    const permissionEntries = [
      ...(node.permissions?.locallySet ?? []),
      ...(node.permissions?.isInheritanceEnabled !== false
        ? (node.permissions?.inherited ?? [])
        : []),
    ];

    const matchingEntries = permissionEntries.filter((entry) =>
      authorities.has(entry.authorityId),
    );

    const hasExplicitDeny = matchingEntries.some(
      (entry) =>
        entry.accessStatus === 'DENIED' && WRITE_PERMISSIONS.has(entry.name),
    );
    if (hasExplicitDeny) {
      return {
        folderId: node.id,
        folderName: node.name,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: false,
        reason: 'La cuenta tiene restringida la carga en esta carpeta.',
      };
    }

    const hasExplicitAllow = matchingEntries.some(
      (entry) =>
        entry.accessStatus === 'ALLOWED' && WRITE_PERMISSIONS.has(entry.name),
    );
    if (hasExplicitAllow) {
      return {
        folderId: node.id,
        folderName: node.name,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: true,
        reason: siteRole
          ? `Permiso verificado en Alfresco (${siteRole}).`
          : 'La cuenta tiene permisos de escritura en esta carpeta.',
      };
    }

    if (siteRole) {
      const canUploadByRole = WRITE_SITE_ROLES.has(siteRole);
      return {
        folderId: node.id,
        folderName: node.name,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: canUploadByRole,
        reason: canUploadByRole
          ? `Permiso verificado por rol en el sitio (${siteRole}).`
          : `Tu rol en el sitio (${siteRole}) solo permite lectura.`,
      };
    }

    return {
      folderId: node.id,
      folderName: node.name,
      folderPath,
      siteId: resolvedSiteId,
      siteRole: null,
      username: trimmedPersonId,
      canUpload: false,
      reason: 'La cuenta no tiene permisos de carga en esta carpeta.',
    };
  }

  private async getSiteDocumentLibraryId(siteId: string): Promise<string | null> {
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(siteId)}/containers/documentLibrary`,
    );

    try {
      const data = await this.requestJson<
        AlfrescoEntryResponse<AlfrescoSiteContainerEntry>
      >(url, { method: 'GET' });
      return data.entry?.id ?? null;
    } catch {
      return null;
    }
  }

  private async getUserGroupIds(personId: string): Promise<Set<string>> {
    if (!personId) {
      return new Set();
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(personId)}/groups`,
      { maxItems: 200 },
    );

    try {
      const data = await this.requestJson<
        AlfrescoListResponse<AlfrescoGroupEntry>
      >(url, { method: 'GET' });
      return new Set(data.list.entries.map((item) => item.entry.id));
    } catch (error) {
      if (error instanceof NotFoundException) {
        return new Set();
      }
      this.logger.warn(
        `No se pudieron consultar los grupos de "${personId}" en Alfresco.`,
      );
      return new Set();
    }
  }

  private async getUserSiteRole(
    personId: string,
    siteId: string,
  ): Promise<AlfrescoSiteRole | null> {
    if (!personId || !siteId) {
      return null;
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(personId)}/sites/${encodeURIComponent(siteId)}`,
    );

    try {
      const data = await this.requestJson<
        AlfrescoEntryResponse<AlfrescoSiteRoleEntry>
      >(url, { method: 'GET' });
      return data.entry?.role ?? data.entry?.site?.role ?? null;
    } catch {
      return null;
    }
  }

  extractSiteIdFromPath(path?: string | null): string | null {
    if (!path) return null;
    const match = /\/Sites\/([^/]+)/i.exec(path);
    return match?.[1] ?? null;
  }

  private splitDisplayName(
    fullName: string | undefined,
    fallback: string,
  ): { firstName: string; lastName?: string } {
    const cleaned = fullName?.trim();
    if (!cleaned) {
      return { firstName: fallback };
    }

    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return { firstName: parts[0] };
    }

    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(' '),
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
