import { Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { PlantillasService } from '../../catalogos/services/plantillas.service';
import { Expediente } from '../entities/expediente.entity';
import { ProyectoHistorialNombre } from '../entities/proyecto-historial-nombre.entity';
import { ProyectoRelacionado } from '../entities/proyecto-relacionado.entity';

export class ExpedientesBase {
  protected readonly logger = new Logger('ExpedientesService');

  constructor(
    @InjectRepository(Expediente)
    protected readonly expedienteRepo: Repository<Expediente>,
    protected readonly alfrescoService: AlfrescoService,
    @Optional() protected readonly auditoriaService?: AuditoriaService,
    @Optional()
    @InjectRepository(ProyectoHistorialNombre)
    protected readonly historialNombreRepo?: Repository<ProyectoHistorialNombre>,
    @Optional()
    @InjectRepository(ProyectoRelacionado)
    protected readonly relacionadoRepo?: Repository<ProyectoRelacionado>,
    @Optional() protected readonly plantillasService?: PlantillasService,
    @Optional() protected readonly dataSource?: DataSource,
    @Optional()
    protected readonly parametrosService?: ParametrosRepositorioService,
  ) {}

  async cleanupAlfrescoFolder(folderId: string): Promise<void> {
    try {
      await this.alfrescoService.deleteNode(folderId, true);
    } catch (cleanupError) {
      this.logger.warn(
        `No se pudo revertir la carpeta ${folderId} en Alfresco tras error de BD: ${
          cleanupError instanceof Error
            ? cleanupError.message
            : String(cleanupError)
        }`,
      );
    }
  }
}
