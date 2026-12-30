import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  AlfrescoNodesExtendedService,
  AlfrescoService,
  type AlfrescoDeletedNode,
  type AlfrescoDeletedNodeList,
  type AlfrescoNode,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { ListPapeleraQueryDto } from '../dto/papelera.dto';
import { SitioLimpiezaService } from './sitio-limpieza.service';

export interface BatchPapeleraResult {
  processed: number;
  failed: Array<{ nodeId: string; error: string }>;
}

@Injectable()
export class PapeleraService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly nodesExtended?: AlfrescoNodesExtendedService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly sitioLimpiezaService?: SitioLimpiezaService,
  ) {}

  async listPapelera(
    query: ListPapeleraQueryDto = {},
  ): Promise<AlfrescoDeletedNodeList> {
    return this.alfrescoService.listDeletedNodes({
      skipCount: query.skipCount ?? 0,
      maxItems: query.maxItems ?? 50,
    });
  }

  getDeletedNode(nodeId: string): Promise<AlfrescoDeletedNode> {
    if (!this.nodesExtended) {
      throw new Error('AlfrescoNodesExtendedService no disponible.');
    }
    return this.nodesExtended.getDeletedNode(nodeId);
  }

  async restoreDeletedNode(
    nodeId: string,
    actor: string,
    targetParentId?: string,
  ): Promise<AlfrescoNode> {
    const restored =
      targetParentId?.trim() && this.nodesExtended
        ? await this.nodesExtended.restoreDeletedNodeToTarget(
            nodeId,
            targetParentId,
          )
        : await this.alfrescoService.restoreDeletedNode(nodeId);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PAPELERA_RESTAURADA',
      recursoTipo: 'PAPELERA',
      recursoId: restored.id,
      recursoNombre: restored.name,
      detalle: targetParentId ? { targetParentId } : undefined,
      nodosModificados: [restored.parentId ?? targetParentId],
    });
    return restored;
  }

  async purgeDeletedNode(nodeId: string, actor: string): Promise<void> {
    const siteId = await this.sitioEnPapelera(nodeId);
    await this.alfrescoService.purgeDeletedNode(nodeId);
    if (siteId) await this.sitioLimpiezaService?.limpiar(siteId, actor);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PAPELERA_PURGADA',
      recursoTipo: 'PAPELERA',
      recursoId: nodeId,
      recursoNombre: nodeId,
    });
  }

  /** Id del sitio si el nodo de la papelera es un sitio. */
  private async sitioEnPapelera(nodeId: string): Promise<string | null> {
    if (!this.nodesExtended) return null;
    try {
      const node = await this.nodesExtended.getDeletedNode(nodeId);
      return node.nodeType === 'st:site' ? node.name : null;
    } catch (error) {
      if (error instanceof NotFoundException) return null;
      throw error;
    }
  }

  async restoreBatch(
    nodeIds: string[],
    actor: string,
    targetParentId?: string,
  ): Promise<BatchPapeleraResult> {
    let processed = 0;
    const failed: Array<{ nodeId: string; error: string }> = [];
    for (const nodeId of nodeIds) {
      try {
        await this.restoreDeletedNode(nodeId, actor, targetParentId);
        processed += 1;
      } catch (error) {
        failed.push({
          nodeId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return { processed, failed };
  }

  async purgeBatch(
    nodeIds: string[],
    actor: string,
  ): Promise<BatchPapeleraResult> {
    let processed = 0;
    const failed: Array<{ nodeId: string; error: string }> = [];
    for (const nodeId of nodeIds) {
      try {
        await this.purgeDeletedNode(nodeId, actor);
        processed += 1;
      } catch (error) {
        failed.push({
          nodeId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return { processed, failed };
  }
}
