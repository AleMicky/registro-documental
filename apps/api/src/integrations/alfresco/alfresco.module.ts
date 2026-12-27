import { SubidasModule } from '../../common/uploads/archivo-subido';
import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth';
import { AlfrescoAuditDiscoveryService } from './alfresco-audit-discovery.service';
import { AlfrescoCmmService } from './alfresco-cmm.service';
import { AlfrescoCollaborationService } from './alfresco-collaboration.service';
import { AlfrescoHttpClient } from './alfresco-http.client';
import { AlfrescoModelsService } from './alfresco-models.service';
import { AlfrescoNodesExtendedService } from './alfresco-nodes-extended.service';
import { AlfrescoSharedLinksService } from './alfresco-shared-links.service';
import { AlfrescoDocumentsController } from './alfresco-documents.controller';
import { AlfrescoController } from './alfresco.controller';
import { AlfrescoService } from './alfresco.service';
import { NodeAccessPolicyRegistry } from './node-access-policy.registry';

@Module({
  imports: [AuthModule, SubidasModule],
  controllers: [AlfrescoController, AlfrescoDocumentsController],
  providers: [
    AlfrescoHttpClient,
    AlfrescoService,
    NodeAccessPolicyRegistry,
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
    NodeAccessPolicyRegistry,
    AlfrescoCmmService,
    AlfrescoNodesExtendedService,
    AlfrescoCollaborationService,
    AlfrescoSharedLinksService,
    AlfrescoModelsService,
    AlfrescoAuditDiscoveryService,
  ],
})
export class AlfrescoModule {}
