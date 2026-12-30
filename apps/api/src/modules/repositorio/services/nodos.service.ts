import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoService,
  type AlfrescoNode,
  type AlfrescoNodeList,
  type AlfrescoNodePermissionsDetail,
} from '../../../integrations/alfresco';
import { AuditoriaService, AutoriaNodosService } from '../../auditoria';
import type {
  CreateRepoFolderDto,
  ListRepoChildrenQueryDto,
  UpdateNodePermissionsDto,
  UpdateRepoFolderDto,
} from '../dto/nodos.dto';

@Injectable()
export class NodosService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly autoria?: AutoriaNodosService,
  ) {}

  async listNodeChildren(
    nodeId: string,
    query: ListRepoChildrenQueryDto = {},
  ): Promise<AlfrescoNodeList> {
    const result = await this.alfrescoService.listChildren(nodeId, {
      skipCount: query.skipCount ?? 0,
      maxItems: query.maxItems ?? 100,
      where: query.onlyFolders ? '(isFolder=true)' : undefined,
      includePermissions: query.onlyFolders,
    });
    const items = await this.conPersonaReal(result.items);
    if (!query.onlyFolders) return { ...result, items };

    // Solo sale el indicador: las reglas ACL no se exponen en el listado.
    return {
      ...result,
      items: items.map(({ permissions, ...node }) => ({
        ...node,
        accesoPersonalizado:
          permissions?.isInheritanceEnabled === false ||
          Boolean(permissions?.locallySet?.length),
      })),
    };
  }

  async createFolder(
    dto: CreateRepoFolderDto,
    actor: string,
  ): Promise<AlfrescoNode> {
    const creada = await this.alfrescoService.createFolder({
      parentId: dto.parentId,
      name: dto.name,
      title: dto.title,
      description: dto.description,
      autoRename: false,
    });
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CARPETA_CREADA',
      recursoTipo: 'REPOSITORIO',
      recursoId: creada.id,
      recursoNombre: creada.name,
      detalle: { descripcion: dto.description },
      nodosModificados: [creada.id, creada.parentId ?? dto.parentId],
    });
    return (await this.conPersonaReal([creada]))[0];
  }

  async updateFolder(
    folderId: string,
    dto: UpdateRepoFolderDto,
    actor: string,
  ): Promise<AlfrescoNode> {
    const actualizada = await this.alfrescoService.updateNode(folderId, {
      name: dto.name,
      title: dto.title,
      description: dto.description,
    });
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CARPETA_ACTUALIZADA',
      recursoTipo: 'REPOSITORIO',
      recursoId: actualizada.id,
      recursoNombre: actualizada.name,
      detalle: { ...dto },
      nodosModificados: [actualizada.id],
    });
    return (await this.conPersonaReal([actualizada]))[0];
  }

  async deleteFolder(
    folderId: string,
    permanent: boolean,
    actor: string,
  ): Promise<void> {
    const carpeta = await this.alfrescoService.getNode(folderId);
    await this.alfrescoService.deleteNode(folderId, permanent);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CARPETA_ELIMINADA',
      recursoTipo: 'REPOSITORIO',
      recursoId: carpeta.id,
      recursoNombre: carpeta.name,
      detalle: { permanent },
      nodosModificados: [carpeta.parentId],
    });
  }

  private async conPersonaReal(nodos: AlfrescoNode[]): Promise<AlfrescoNode[]> {
    return this.autoria ? this.autoria.conPersonaReal(nodos) : nodos;
  }

  async getNodePermissions(
    nodeId: string,
  ): Promise<AlfrescoNodePermissionsDetail> {
    return this.alfrescoService.getNodePermissions(nodeId);
  }

  async updateNodePermissions(
    nodeId: string,
    dto: UpdateNodePermissionsDto,
    actor: string,
  ): Promise<AlfrescoNodePermissionsDetail> {
    const updated = await this.alfrescoService.updateNodePermissions(nodeId, {
      isInheritanceEnabled: dto.isInheritanceEnabled,
      locallySet: dto.locallySet,
    });

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'ACL_ACTUALIZADA',
      recursoTipo: 'ACL',
      recursoId: updated.nodeId,
      recursoNombre: updated.path ?? updated.name,
      detalle: {
        isInheritanceEnabled: updated.isInheritanceEnabled,
        locallySetCount: updated.locallySet.length,
      },
    });

    return updated;
  }
}
