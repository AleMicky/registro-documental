import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AlfrescoSite,
  AlfrescoSiteList,
  AlfrescoSyncUserInput,
  AlfrescoUserSite,
  CreateSiteParams,
  UpdateSiteParams,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import { AlfrescoPeopleApi } from './alfresco-people.api';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
  AlfrescoSiteRoleEntry,
  AlfrescoSiteContainerEntry,
  AlfrescoSiteEntry,
} from './alfresco-api.types';

export class AlfrescoSitesApi extends AlfrescoApiBase {
  constructor(
    configService: ConfigService,
    private readonly people: AlfrescoPeopleApi,
  ) {
    super(configService);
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
      const synced = await this.people.ensureUserExists(personOrUser);
      trimmedPersonId = synced.personId || trimmedPersonId;
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(trimmedPersonId)}/sites`,
      { maxItems: 100 },
    );

    let data: AlfrescoListResponse<AlfrescoSiteRoleEntry>;
    try {
      data = await this.requestJson<
        AlfrescoListResponse<AlfrescoSiteRoleEntry>
      >(url, { method: 'GET' });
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

  async listSites(
    options: {
      skipCount?: number;
      maxItems?: number;
      includeDocumentLibrary?: boolean;
    } = {},
  ): Promise<AlfrescoSiteList> {
    const url = this.buildCoreUrl('/sites', {
      skipCount: options.skipCount ?? 0,
      maxItems: options.maxItems ?? 100,
    });

    const data = await this.requestJson<
      AlfrescoListResponse<AlfrescoSiteEntry>
    >(url, { method: 'GET' });

    const includeDocLib = options.includeDocumentLibrary !== false;
    const rawSites = data.list.entries.map((item) => item.entry);

    const items = await Promise.all(
      rawSites.map(async (site): Promise<AlfrescoSite> => ({
        id: site.id,
        guid: site.guid,
        title: site.title || site.id,
        description: site.description,
        visibility: site.visibility || 'PRIVATE',
        role: site.role,
        documentLibraryId: includeDocLib
          ? await this.getSiteDocumentLibraryId(site.id)
          : null,
      })),
    );

    return {
      items: items.sort((a, b) => a.title.localeCompare(b.title, 'es')),
      pagination: data.list.pagination,
    };
  }

  async getSite(siteId: string): Promise<AlfrescoSite> {
    const cleanId = siteId.trim();
    const url = this.buildCoreUrl(`/sites/${encodeURIComponent(cleanId)}`);
    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSiteEntry>
    >(url, { method: 'GET' });
    const site = data.entry;
    const documentLibraryId = await this.getSiteDocumentLibraryId(site.id);

    return {
      id: site.id,
      guid: site.guid,
      title: site.title || site.id,
      description: site.description,
      visibility: site.visibility || 'PRIVATE',
      role: site.role,
      documentLibraryId,
    };
  }

  async createSite(params: CreateSiteParams): Promise<AlfrescoSite> {
    const url = this.buildCoreUrl('/sites');
    const body: Record<string, unknown> = {
      title: params.title.trim(),
      visibility: params.visibility,
    };
    if (params.id?.trim()) {
      body.id = params.id.trim();
    }
    if (params.description !== undefined) {
      body.description = params.description.trim();
    }

    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSiteEntry>
    >(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const site = data.entry;
    const documentLibraryId = await this.getSiteDocumentLibraryId(site.id);

    return {
      id: site.id,
      guid: site.guid,
      title: site.title || site.id,
      description: site.description,
      visibility: site.visibility || params.visibility,
      role: site.role,
      documentLibraryId,
    };
  }

  async updateSite(
    siteId: string,
    params: UpdateSiteParams,
  ): Promise<AlfrescoSite> {
    const cleanId = siteId.trim();
    const url = this.buildCoreUrl(`/sites/${encodeURIComponent(cleanId)}`);
    const body: Record<string, unknown> = {};
    if (params.title !== undefined) {
      body.title = params.title.trim();
    }
    if (params.description !== undefined) {
      body.description = params.description.trim();
    }
    if (params.visibility !== undefined) {
      body.visibility = params.visibility;
    }

    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSiteEntry>
    >(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const site = data.entry;
    const documentLibraryId = await this.getSiteDocumentLibraryId(site.id);

    return {
      id: site.id,
      guid: site.guid,
      title: site.title || site.id,
      description: site.description,
      visibility: site.visibility || 'PRIVATE',
      role: site.role,
      documentLibraryId,
    };
  }

  async deleteSite(siteId: string, permanent = false): Promise<void> {
    const cleanId = siteId.trim();
    const url = this.buildCoreUrl(`/sites/${encodeURIComponent(cleanId)}`, {
      permanent,
    });

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: { Authorization: this.authHeader },
    });

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async getSiteDocumentLibraryId(siteId: string): Promise<string | null> {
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
}
