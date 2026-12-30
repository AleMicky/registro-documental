import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { SeguridadModule } from '../seguridad';
import { AuditoriaController } from './auditoria.controller';
import { AuditoriaService } from './auditoria.service';
import { AutoriaNodosService } from './autoria-nodos.service';
import { AuditoriaLog } from './entities/auditoria-log.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([AuditoriaLog]),
    AuthModule,
    AlfrescoModule,
    SeguridadModule,
  ],
  controllers: [AuditoriaController],
  providers: [AuditoriaService, AutoriaNodosService],
  exports: [AuditoriaService, AutoriaNodosService],
})
export class AuditoriaModule {}
