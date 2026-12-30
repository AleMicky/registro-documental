import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { CarpetaMetadatosConfig } from '../entities/carpeta-metadatos-config.entity';
import { CarpetaMetadatosConsultas } from './carpeta-metadatos/carpeta-metadatos-consultas';
import { CarpetaMetadatosCambios } from './carpeta-metadatos/carpeta-metadatos-cambios';

@Injectable()
export class CarpetaMetadatosService {
  readonly getDetalle: CarpetaMetadatosConsultas['getDetalle'];
  readonly getEffectiveConfig: CarpetaMetadatosConsultas['getEffectiveConfig'];
  readonly listCamposVisiblesPorSitio: CarpetaMetadatosConsultas['listCamposVisiblesPorSitio'];
  readonly updateAlfrescoMetadatos: CarpetaMetadatosCambios['updateAlfrescoMetadatos'];
  readonly upsertConfig: CarpetaMetadatosCambios['upsertConfig'];
  readonly deleteConfig: CarpetaMetadatosCambios['deleteConfig'];

  constructor(
    @InjectRepository(CarpetaMetadatosConfig)
    configRepo: Repository<CarpetaMetadatosConfig>,
    alfrescoService: AlfrescoService,
    @Optional()
    parametrosService?: ParametrosRepositorioService,
    @Optional() auditoriaService?: AuditoriaService,
    @Optional()
    camposDocumentoService?: CamposDocumentoService,
  ) {
    const consultas = new CarpetaMetadatosConsultas(
      configRepo,
      alfrescoService,
      parametrosService,
      auditoriaService,
      camposDocumentoService,
    );
    const cambios = new CarpetaMetadatosCambios(
      configRepo,
      alfrescoService,
      parametrosService,
      auditoriaService,
      camposDocumentoService,
    );

    this.getDetalle = consultas.getDetalle.bind(consultas);
    this.getEffectiveConfig = consultas.getEffectiveConfig.bind(consultas);
    this.listCamposVisiblesPorSitio = consultas.listCamposVisiblesPorSitio.bind(consultas);
    this.updateAlfrescoMetadatos =
      cambios.updateAlfrescoMetadatos.bind(cambios);
    this.upsertConfig = cambios.upsertConfig.bind(cambios);
    this.deleteConfig = cambios.deleteConfig.bind(cambios);
  }
}
