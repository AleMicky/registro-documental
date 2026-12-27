import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoService,
  type AlfrescoSite,
  type AlfrescoSiteGroupMember,
  type AlfrescoSiteList,
  type AlfrescoSitePersonMember,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  AddSiteGroupMemberDto,
  AddSitePersonMemberDto,
  CreateSitioDto,
  ListSitiosQueryDto,
  UpdateSiteMemberRoleDto,
  UpdateSitioDto,
} from '../dto/sitios.dto';
import type { RepositorioSitioDetalle } from '../types/repositorio.types';
import { SitioInicialService } from './sitio-inicial.service';
import { SitioLimpiezaService } from './sitio-limpieza.service';

@Injectable()
export class SitiosService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly sitioInicialService?: SitioInicialService,
    @Optional() private readonly sitioLimpiezaService?: SitioLimpiezaService,
  ) {}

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

  async createSitio(dto: CreateSitioDto, actor: string): Promise<AlfrescoSite> {
    const slugId = dto.id?.trim() || this.slugifySiteId(dto.title);

    const created = await this.alfrescoService.createSite({
      id: slugId,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      visibility: dto.visibility,
    });

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'SITIO_CREADO',
      recursoTipo: 'SITIO',
      recursoId: created.id,
      recursoNombre: created.title,
      detalle: { visibility: created.visibility },
    });

    await this.sitioInicialService?.inicializar(created, actor);

    return created;
  }

  async updateSitio(
    siteId: string,
    dto: UpdateSitioDto,
    actor: string,
  ): Promise<AlfrescoSite> {
    const updated = await this.alfrescoService.updateSite(siteId, {
      title: dto.title,
      description: dto.description,
      visibility: dto.visibility,
    });

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'SITIO_ACTUALIZADO',
      recursoTipo: 'SITIO',
      recursoId: updated.id,
      recursoNombre: updated.title,
      detalle: { visibility: updated.visibility },
    });

    return updated;
  }

  async deleteSitio(
    siteId: string,
    permanent = false,
    actor: string,
  ): Promise<void> {
    await this.alfrescoService.deleteSite(siteId, permanent);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'SITIO_ELIMINADO',
      recursoTipo: 'SITIO',
      recursoId: siteId,
      recursoNombre: siteId,
      detalle: { permanent },
    });
    // En la papelera el sitio se puede restaurar: sus datos se conservan.
    if (permanent) await this.sitioLimpiezaService?.limpiar(siteId, actor);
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
