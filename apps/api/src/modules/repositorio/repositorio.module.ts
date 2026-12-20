import { Module } from '@nestjs/common';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { SeguridadModule } from '../seguridad';
import { RepositorioController } from './repositorio.controller';
import { RepositorioService } from './repositorio.service';

@Module({
  imports: [AuthModule, AlfrescoModule, SeguridadModule],
  controllers: [RepositorioController],
  providers: [RepositorioService],
  exports: [RepositorioService],
})
export class RepositorioModule {}
