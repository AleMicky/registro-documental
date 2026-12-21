import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoService,
  type AlfrescoDeletedNodeList,
  type AlfrescoNode,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { ListPapeleraQueryDto } from '../dto/papelera.dto';

@Injectable()
export class PapeleraService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  async listPapelera(
    query: ListPapeleraQueryDto = {},
  ): Promise<AlfrescoDeletedNodeList> {
    return this.alfrescoService.listDeletedNodes({
      skipCount: query.skipCount ?? 0,
      maxItems: query.maxItems ?? 50,
    });
  }

  async restoreDeletedNode(
    nodeId: string,
    actor = 'admin',
  ): Promise<AlfrescoNode> {
    const restored = await this.alfrescoService.restoreDeletedNode(nodeId);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PAPELERA_RESTAURADA',
      recursoTipo: 'PAPELERA',
      recursoId: restored.id,
      recursoNombre: restored.name,
    });
    return restored;
  }

  async purgeDeletedNode(nodeId: string, actor = 'admin'): Promise<void> {
    await this.alfrescoService.purgeDeletedNode(nodeId);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PAPELERA_PURGADA',
      recursoTipo: 'PAPELERA',
      recursoId: nodeId,
      recursoNombre: nodeId,
    });
  }
}
