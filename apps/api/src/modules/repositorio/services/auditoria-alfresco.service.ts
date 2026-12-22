import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoAuditDiscoveryService,
  type AlfrescoAuditApp,
  type AlfrescoAuditEntryList,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  ListAuditEntriesQueryDto,
  UpdateAuditAppDto,
} from '../dto/auditoria-alfresco.dto';

@Injectable()
export class AuditoriaAlfrescoService {
  constructor(
    private readonly auditDiscovery: AlfrescoAuditDiscoveryService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  listApplications(): Promise<AlfrescoAuditApp[]> {
    return this.auditDiscovery.listAuditApplications();
  }

  async updateApplication(
    appId: string,
    dto: UpdateAuditAppDto,
    actor = 'admin',
  ): Promise<AlfrescoAuditApp> {
    const updated = await this.auditDiscovery.updateAuditApplication(
      appId,
      dto.isEnabled,
    );
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'ALFRESCO_AUDIT_APP_ACTUALIZADA',
      recursoTipo: 'AUDIT_APP',
      recursoId: appId,
      detalle: { isEnabled: dto.isEnabled },
    });
    return updated;
  }

  listEntries(
    appId: string,
    query: ListAuditEntriesQueryDto = {},
  ): Promise<AlfrescoAuditEntryList> {
    return this.auditDiscovery.listAuditEntries(appId, query);
  }
}
