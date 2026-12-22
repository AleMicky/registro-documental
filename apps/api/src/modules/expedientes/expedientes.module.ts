import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { Expediente } from './entities/expediente.entity';
import { ProyectoHistorialNombre } from './entities/proyecto-historial-nombre.entity';
import { ProyectoRelacionado } from './entities/proyecto-relacionado.entity';
import { ExpedientesService } from './expedientes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Expediente,
      ProyectoHistorialNombre,
      ProyectoRelacionado,
    ]),
    AuthModule,
    AlfrescoModule,
    CatalogosModule,
  ],
  controllers: [],
  providers: [ExpedientesService],
  exports: [ExpedientesService, TypeOrmModule],
})
export class ExpedientesModule {}
