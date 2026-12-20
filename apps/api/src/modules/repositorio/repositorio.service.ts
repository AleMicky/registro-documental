import { Injectable } from '@nestjs/common';
import {
  AlfrescoService,
  type AlfrescoDeletedNodeList,
  type AlfrescoNode,
  type AlfrescoNodeList,
  type AlfrescoNodePermissionsDetail,
  type AlfrescoSite,
  type AlfrescoSiteGroupMember,
  type AlfrescoSiteList,
  type AlfrescoSitePersonMember,
} from '../../integrations/alfresco';
import type {
  AddSiteGroupMemberDto,
  AddSitePersonMemberDto,
  CreateRepoFolderDto,
  CreateSitioDto,
  ListPapeleraQueryDto,
  ListRepoChildrenQueryDto,
  ListSitiosQueryDto,
  UpdateNodePermissionsDto,
  UpdateRepoFolderDto,
  UpdateSiteMemberRoleDto,
  UpdateSitioDto,
} from './dto/repositorio.dto';
import type {
  RepositorioAutoridadesResponse,
  RepositorioSitioDetalle,
} from './types/repositorio.types';

const SYSTEM_USERNAMES = new Set(['guest', 'system']);

@Injectable()
export class RepositorioService {
  constructor(private readonly alfrescoService: AlfrescoService) {}

  async listSitios(query: ListSitiosQueryDto = {}): Promise<AlfrescoSiteList> {
    const result = await this.alfrescoService.listSites({
      skipCount: query.skipCount ?? 0,
      maxItems: query.maxItems ?? 100,
      includeDocumentLibrary: true,
    });

    const term = query.search?.trim().toLowerCase();
    if (!term) {
      return result;
    }

    const filtered = result.items.filter(
      (site) =>
        site.title.toLowerCase().includes(term) ||
        site.id.toLowerCase().includes(term) ||
        (site.description ?? '').toLowerCase().includes(term),
    );

    return {
      items: filtered,
      pagination: {
        ...result.pagination,
        count: filtered.length,
        totalItems: filtered.length,
        hasMoreItems: false,
      },
    };
  }

  async getSitioDetalle(siteId: string): Promise<RepositorioSitioDetalle> {
    const [site, groupMembers, personMembers] = await Promise.all([
      this.alfrescoService.getSite(siteId),
      this.alfrescoService.listSiteGroupMembers(siteId),
      this.alfrescoService.listSiteMembers(siteId),
    ]);

    return {
      site,
      groupMembers,
      personMembers,
    };
  }

  async createSitio(dto: CreateSitioDto): Promise<AlfrescoSite> {
    const slugId = dto.id?.trim() || this.slugifySiteId(dto.title);

    return this.alfrescoService.createSite({
      id: slugId,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      visibility: dto.visibility,
    });
  }

  async updateSitio(
    siteId: string,
    dto: UpdateSitioDto,
  ): Promise<AlfrescoSite> {
    return this.alfrescoService.updateSite(siteId, {
      title: dto.title,
      description: dto.description,
      visibility: dto.visibility,
    });
  }

  async deleteSitio(siteId: string, permanent = false): Promise<void> {
    await this.alfrescoService.deleteSite(siteId, permanent);
  }

  async addSiteGroupMember(
    siteId: string,
    dto: AddSiteGroupMemberDto,
  ): Promise<AlfrescoSiteGroupMember> {
    return this.alfrescoService.addSiteGroupMember(
      siteId,
      dto.groupId,
      dto.role,
    );
  }

  async updateSiteGroupMemberRole(
    siteId: string,
    groupId: string,
    dto: UpdateSiteMemberRoleDto,
  ): Promise<AlfrescoSiteGroupMember> {
    return this.alfrescoService.updateSiteGroupMemberRole(
      siteId,
      groupId,
      dto.role,
    );
  }

  async removeSiteGroupMember(siteId: string, groupId: string): Promise<void> {
    await this.alfrescoService.removeSiteGroupMember(siteId, groupId);
  }

  async addSitePersonMember(
    siteId: string,
    dto: AddSitePersonMemberDto,
  ): Promise<AlfrescoSitePersonMember> {
    return this.alfrescoService.addSiteMember(siteId, dto.username, dto.role);
  }

  async updateSitePersonMemberRole(
    siteId: string,
    username: string,
    dto: UpdateSiteMemberRoleDto,
  ): Promise<AlfrescoSitePersonMember> {
    return this.alfrescoService.updateSiteMemberRole(
      siteId,
      username,
      dto.role,
    );
  }

  async removeSitePersonMember(
    siteId: string,
    username: string,
  ): Promise<void> {
    await this.alfrescoService.removeSiteMember(siteId, username);
  }

  async listNodeChildren(
    nodeId: string,
    query: ListRepoChildrenQueryDto = {},
  ): Promise<AlfrescoNodeList> {
    return this.alfrescoService.listChildren(nodeId, {
      skipCount: query.skipCount ?? 0,
      maxItems: query.maxItems ?? 100,
      where: query.onlyFolders ? '(isFolder=true)' : undefined,
    });
  }

  async createFolder(dto: CreateRepoFolderDto): Promise<AlfrescoNode> {
    return this.alfrescoService.createFolder({
      parentId: dto.parentId,
      name: dto.name,
      title: dto.title,
      description: dto.description,
      autoRename: false,
    });
  }

  async updateFolder(
    folderId: string,
    dto: UpdateRepoFolderDto,
  ): Promise<AlfrescoNode> {
    return this.alfrescoService.updateNode(folderId, {
      name: dto.name,
      title: dto.title,
      description: dto.description,
    });
  }

  async deleteFolder(folderId: string, permanent = false): Promise<void> {
    await this.alfrescoService.deleteNode(folderId, permanent);
  }

  async getNodePermissions(
    nodeId: string,
  ): Promise<AlfrescoNodePermissionsDetail> {
    return this.alfrescoService.getNodePermissions(nodeId);
  }

  async updateNodePermissions(
    nodeId: string,
    dto: UpdateNodePermissionsDto,
  ): Promise<AlfrescoNodePermissionsDetail> {
    return this.alfrescoService.updateNodePermissions(nodeId, {
      isInheritanceEnabled: dto.isInheritanceEnabled,
      locallySet: dto.locallySet,
    });
  }

  async listAutoridades(): Promise<RepositorioAutoridadesResponse> {
    const [groupsResponse, people] = await Promise.all([
      this.alfrescoService.listGroups({ maxItems: 200 }),
      this.alfrescoService.listAllPeople(100),
    ]);

    const filteredGroups = groupsResponse.items
      .filter((group) => {
        if (group.id.startsWith('GROUP_site_')) return false;
        if (group.id === 'GROUP_EMAIL_CONTRIBUTORS') return false;
        return true;
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));

    const hasEveryone = filteredGroups.some((g) => g.id === 'GROUP_EVERYONE');
    if (!hasEveryone) {
      filteredGroups.push({
        id: 'GROUP_EVERYONE',
        displayName: 'Todos los usuarios (GROUP_EVERYONE)',
        isRoot: true,
      });
    }

    const filteredUsers = people
      .filter((person) => !SYSTEM_USERNAMES.has(person.id.toLowerCase()))
      .sort((a, b) =>
        (a.displayName || a.id).localeCompare(b.displayName || b.id, 'es'),
      );

    return {
      groups: filteredGroups,
      users: filteredUsers,
    };
  }

  async listPapelera(
    query: ListPapeleraQueryDto = {},
  ): Promise<AlfrescoDeletedNodeList> {
    return this.alfrescoService.listDeletedNodes({
      skipCount: query.skipCount ?? 0,
      maxItems: query.maxItems ?? 50,
    });
  }

  async restoreDeletedNode(nodeId: string): Promise<AlfrescoNode> {
    return this.alfrescoService.restoreDeletedNode(nodeId);
  }

  async purgeDeletedNode(nodeId: string): Promise<void> {
    await this.alfrescoService.purgeDeletedNode(nodeId);
  }

  private slugifySiteId(title: string): string {
    const slug = title
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);

    return slug || `sitio-${Date.now()}`;
  }
}
