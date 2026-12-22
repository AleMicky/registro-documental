import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth';
import { AlfrescoAuditDiscoveryService } from './alfresco-audit-discovery.service';
import { AlfrescoCmmService } from './alfresco-cmm.service';
import { AlfrescoCollaborationService } from './alfresco-collaboration.service';
import { AlfrescoHttpClient } from './alfresco-http.client';
import { AlfrescoModelsService } from './alfresco-models.service';
import { AlfrescoNodesExtendedService } from './alfresco-nodes-extended.service';
import { AlfrescoSharedLinksService } from './alfresco-shared-links.service';
import { AlfrescoController } from './alfresco.controller';
import { AlfrescoService } from './alfresco.service';

@Module({
  imports: [AuthModule],
  controllers: [AlfrescoController],
  providers: [
    AlfrescoHttpClient,
    AlfrescoService,
    AlfrescoCmmService,
    AlfrescoNodesExtendedService,
    AlfrescoCollaborationService,
    AlfrescoSharedLinksService,
    AlfrescoModelsService,
    AlfrescoAuditDiscoveryService,
  ],
  exports: [
    AlfrescoHttpClient,
    AlfrescoService,
    AlfrescoCmmService,
    AlfrescoNodesExtendedService,
    AlfrescoCollaborationService,
    AlfrescoSharedLinksService,
    AlfrescoModelsService,
    AlfrescoAuditDiscoveryService,
  ],
})
export class AlfrescoModule {}
