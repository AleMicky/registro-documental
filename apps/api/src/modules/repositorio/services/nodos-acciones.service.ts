import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoNodesExtendedService,
  AlfrescoService,
  carpetaContenedora,
  NodeAccessPolicyRegistry,
  type AlfrescoDownloadStatus,
  type AlfrescoNode,
  type AlfrescoRendition,
  type AlfrescoVersion,
  type AlfrescoVersionList,
  type DownloadedContent,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateDownloadZipDto,
  CreateRenditionDto,
  LockNodeDto,
  MoveOrCopyNodeDto,
  RevertVersionDto,
} from '../dto/nodos-acciones.dto';

@Injectable()
export class NodosAccionesService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly nodesExtended: AlfrescoNodesExtendedService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly nodeAccess?: NodeAccessPolicyRegistry,
  ) {}

  private async validarNombre(nodeId: string, nombre?: string): Promise<void> {
    if (!nombre?.trim() || !this.nodeAccess) return;
    const nodo = await this.alfrescoService.getNode(nodeId);
    if (!nodo.isFolder) {
      await this.nodeAccess.assertRenameAllowed(nodo.name, nombre);
    }
  }

  getNodeDetail(nodeId: string): Promise<AlfrescoNode> {
    return this.alfrescoService.getNode(nodeId);
  }

  async moveNode(
    nodeId: string,
    dto: MoveOrCopyNodeDto,
    actor: string,
  ): Promise<AlfrescoNode> {
    await this.validarNombre(nodeId, dto.name);
    const origen = await carpetaContenedora(this.alfrescoService, nodeId);
    const moved = await this.alfrescoService.moveNode(
      nodeId,
      dto.targetParentId,
      dto.name,
    );
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'NODO_MOVIDO',
      recursoTipo: 'NODO',
      recursoId: moved.id,
      recursoNombre: moved.name,
      detalle: { targetParentId: dto.targetParentId },
      nodosModificados: [origen, dto.targetParentId],
    });
    return moved;
  }

  async copyNode(
    nodeId: string,
    dto: MoveOrCopyNodeDto,
    actor: string,
  ): Promise<AlfrescoNode> {
    await this.validarNombre(nodeId, dto.name);
    const copied = await this.nodesExtended.copyNode(
      nodeId,
      dto.targetParentId,
      dto.name,
    );
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'NODO_COPIADO',
      recursoTipo: 'NODO',
      recursoId: copied.id,
      recursoNombre: copied.name,
      detalle: { sourceNodeId: nodeId, targetParentId: dto.targetParentId },
      nodosModificados: [copied.id, dto.targetParentId],
    });
    return copied;
  }

  async lockNode(
    nodeId: string,
    dto: LockNodeDto,
    actor: string,
  ): Promise<AlfrescoNode> {
    const locked = await this.nodesExtended.lockNode(nodeId, dto);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'NODO_BLOQUEADO',
      recursoTipo: 'NODO',
      recursoId: locked.id,
      recursoNombre: locked.name,
      detalle: { type: dto.type ?? 'ALLOW_OWNER_CHANGES' },
    });
    return locked;
  }

  async unlockNode(nodeId: string, actor: string): Promise<AlfrescoNode> {
    const unlocked = await this.nodesExtended.unlockNode(nodeId);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'NODO_DESBLOQUEADO',
      recursoTipo: 'NODO',
      recursoId: unlocked.id,
      recursoNombre: unlocked.name,
    });
    return unlocked;
  }

  listVersions(nodeId: string): Promise<AlfrescoVersionList> {
    return this.alfrescoService.listVersions(nodeId);
  }

  downloadVersionContent(
    nodeId: string,
    versionId: string,
    attachment = true,
  ): Promise<DownloadedContent> {
    return this.alfrescoService.downloadVersionContent(
      nodeId,
      versionId,
      attachment,
    );
  }

  async revertVersion(
    nodeId: string,
    versionId: string,
    dto: RevertVersionDto,
    actor: string,
  ): Promise<AlfrescoVersion> {
    const reverted = await this.nodesExtended.revertVersion(
      nodeId,
      versionId,
      dto,
    );
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'VERSION_REVERTIDA',
      recursoTipo: 'NODO',
      recursoId: nodeId,
      recursoNombre: reverted.name,
      detalle: { versionId, majorVersion: dto.majorVersion ?? true },
    });
    return reverted;
  }

  async deleteVersion(
    nodeId: string,
    versionId: string,
    actor: string,
  ): Promise<void> {
    await this.nodesExtended.deleteVersion(nodeId, versionId);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'VERSION_ELIMINADA',
      recursoTipo: 'NODO',
      recursoId: nodeId,
      detalle: { versionId },
    });
  }

  listRenditions(nodeId: string): Promise<AlfrescoRendition[]> {
    return this.nodesExtended.listRenditions(nodeId);
  }

  createRendition(nodeId: string, dto: CreateRenditionDto): Promise<void> {
    return this.nodesExtended.createRendition(nodeId, dto.id);
  }

  downloadRenditionContent(
    nodeId: string,
    renditionId: string,
    attachment = false,
  ): Promise<DownloadedContent> {
    return this.nodesExtended.downloadRenditionContent(
      nodeId,
      renditionId,
      attachment,
    );
  }

  createDownloadZip(dto: CreateDownloadZipDto): Promise<AlfrescoDownloadStatus> {
    return this.nodesExtended.createDownloadZip(dto.nodeIds);
  }

  getDownloadStatus(downloadId: string): Promise<AlfrescoDownloadStatus> {
    return this.nodesExtended.getDownloadStatus(downloadId);
  }

  downloadZipContent(downloadId: string): Promise<DownloadedContent> {
    return this.alfrescoService.downloadContent(downloadId, true);
  }
}
