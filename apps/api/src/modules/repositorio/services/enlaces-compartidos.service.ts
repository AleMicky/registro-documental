import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoSharedLinksService,
  type AlfrescoSharedLink,
  type AlfrescoSharedLinkList,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateEnlaceCompartidoDto,
  ListEnlacesCompartidosQueryDto,
} from '../dto/enlaces-compartidos.dto';

@Injectable()
export class EnlacesCompartidosService {
  constructor(
    private readonly sharedLinks: AlfrescoSharedLinksService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  listSharedLinks(
    query: ListEnlacesCompartidosQueryDto = {},
  ): Promise<AlfrescoSharedLinkList> {
    return this.sharedLinks.listSharedLinks(
      query.skipCount ?? 0,
      query.maxItems ?? 50,
    );
  }

  async createSharedLink(
    dto: CreateEnlaceCompartidoDto,
    actor = 'admin',
  ): Promise<AlfrescoSharedLink> {
    const created = await this.sharedLinks.createSharedLink(
      dto.nodeId,
      dto.expiresAt,
    );
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'ENLACE_COMPARTIDO_CREADO',
      recursoTipo: 'SHARED_LINK',
      recursoId: created.id,
      recursoNombre: created.name,
      detalle: { nodeId: created.nodeId, expiresAt: created.expiresAt ?? null },
    });
    return created;
  }

  async deleteSharedLink(sharedId: string, actor = 'admin'): Promise<void> {
    await this.sharedLinks.deleteSharedLink(sharedId);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'ENLACE_COMPARTIDO_REVOCADO',
      recursoTipo: 'SHARED_LINK',
      recursoId: sharedId,
    });
  }
}
