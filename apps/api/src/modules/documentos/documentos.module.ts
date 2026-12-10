import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlfrescoModule } from '../../integrations/alfresco';
import { AuthModule } from '../auth';
import { ExpedientesModule } from '../expedientes';
import { DocumentosController } from './documentos.controller';
import { DocumentosService } from './documentos.service';
import { Documento } from './entities/documento.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Documento]),
    AuthModule,
    AlfrescoModule,
    ExpedientesModule,
  ],
  controllers: [DocumentosController],
  providers: [DocumentosService],
  exports: [DocumentosService, TypeOrmModule],
})
export class DocumentosModule {}
