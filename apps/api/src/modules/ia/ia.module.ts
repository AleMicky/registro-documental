import { Module } from '@nestjs/common';
import { SubidasModule } from '../../common/uploads/archivo-subido';
import { AlfrescoModule } from '../../integrations/alfresco';
import { OllamaModule } from '../../integrations/ollama';
import { TextoDocumentoModule } from '../../integrations/texto-documento';
import { AuthModule } from '../auth';
import { CatalogosModule } from '../catalogos';
import { ExpedientesModule } from '../expedientes';
import { RepositorioModule } from '../repositorio';
import {
  IaEstadoController,
  SugerenciasMetadatosController,
} from './controllers';
import {
  CamposSugeriblesService,
  SugerenciasMetadatosService,
} from './services';

@Module({
  imports: [
    AuthModule,
    AlfrescoModule,
    CatalogosModule,
    ExpedientesModule,
    RepositorioModule,
    OllamaModule,
    TextoDocumentoModule,
    SubidasModule,
  ],
  controllers: [IaEstadoController, SugerenciasMetadatosController],
  providers: [CamposSugeriblesService, SugerenciasMetadatosService],
})
export class IaModule {}
