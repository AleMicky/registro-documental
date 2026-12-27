import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoService,
  type AlfrescoNode,
  type AlfrescoNodeList,
  type AlfrescoNodePermissionsDetail,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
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
    if (!query.onlyFolders) return result;

    // Solo sale el indicador: las reglas ACL no se exponen en el listado.
    return {
      ...result,
      items: result.items.map(({ permissions, ...node }) => ({
        ...node,
        accesoPersonalizado:
          permissions?.isInheritanceEnabled === false ||
          Boolean(permissions?.locallySet?.length),
      })),
    };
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
