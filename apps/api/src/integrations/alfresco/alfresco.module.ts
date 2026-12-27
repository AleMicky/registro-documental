import { SubidasModule } from '../../common/uploads/archivo-subido';
import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth';
import { AlfrescoAsociacionesService } from './alfresco-asociaciones.service';
import { AlfrescoAuditDiscoveryService } from './alfresco-audit-discovery.service';
import { AlfrescoCmmService } from './alfresco-cmm.service';
import { AlfrescoHttpClient } from './alfresco-http.client';
import { AlfrescoModelsService } from './alfresco-models.service';
import { AlfrescoNodesExtendedService } from './alfresco-nodes-extended.service';
import { AlfrescoSharedLinksService } from './alfresco-shared-links.service';
import { AlfrescoDocumentsController } from './alfresco-documents.controller';
import { AlfrescoController } from './alfresco.controller';
import { AlfrescoService } from './alfresco.service';
import { AlfrescoThumbnailService } from './alfresco-thumbnail.service';
import { NodeAccessPolicyRegistry } from './node-access-policy.registry';

@Module({
  imports: [AuthModule, SubidasModule],
  controllers: [AlfrescoController, AlfrescoDocumentsController],
  providers: [
    AlfrescoThumbnailService,
    AlfrescoHttpClient,
    AlfrescoService,
    NodeAccessPolicyRegistry,
    AlfrescoCmmService,
    AlfrescoNodesExtendedService,
    AlfrescoSharedLinksService,
    AlfrescoModelsService,
    AlfrescoAuditDiscoveryService,
    AlfrescoAsociacionesService,
  ],
  exports: [
    AlfrescoHttpClient,
    AlfrescoService,
    NodeAccessPolicyRegistry,
    AlfrescoCmmService,
    AlfrescoNodesExtendedService,
    AlfrescoSharedLinksService,
    AlfrescoModelsService,
    AlfrescoAuditDiscoveryService,
    AlfrescoAsociacionesService,
  ],
})
export class AlfrescoModule {}
