import { Module } from '@nestjs/common';
import { AuthModule } from '../../modules/auth';
import { AlfrescoController } from './alfresco.controller';
import { AlfrescoService } from './alfresco.service';

@Module({
  imports: [AuthModule],
  controllers: [AlfrescoController],
  providers: [AlfrescoService],
  exports: [AlfrescoService],
})
export class AlfrescoModule {}
