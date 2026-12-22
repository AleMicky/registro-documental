import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth';
import { AlfrescoCmmService } from './alfresco-cmm.service';
import { AlfrescoController } from './alfresco.controller';
import { AlfrescoService } from './alfresco.service';

@Module({
  imports: [AuthModule],
  controllers: [AlfrescoController],
  providers: [AlfrescoService, AlfrescoCmmService],
  exports: [AlfrescoService, AlfrescoCmmService],
})
export class AlfrescoModule {}
