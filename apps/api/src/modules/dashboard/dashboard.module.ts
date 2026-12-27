import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { Documento } from '../documentos/entities/documento.entity';
import { Expediente } from '../expedientes/entities/expediente.entity';
import { DocumentosModule } from '../documentos';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

import { CatalogosModule } from '../catalogos';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expediente, Documento]),
    AuthModule,
    AlfrescoModule,
    DocumentosModule,
    CatalogosModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
