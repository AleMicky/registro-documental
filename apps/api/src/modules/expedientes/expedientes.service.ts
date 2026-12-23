import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AlfrescoService } from '../../integrations/alfresco';
import { AuditoriaService } from '../auditoria';
import { ParametrosRepositorioService } from '../catalogos/services/parametros-repositorio.service';
import { PlantillasService } from '../catalogos/services/plantillas.service';
import { Expediente } from './entities/expediente.entity';
import { ProyectoHistorialNombre } from './entities/proyecto-historial-nombre.entity';
import { ProyectoRelacionado } from './entities/proyecto-relacionado.entity';
import { ExpedientesCodigos } from './expedientes/expedientes-codigos';
import { ExpedientesConsultas } from './expedientes/expedientes-consultas';
import { ExpedientesCambios } from './expedientes/expedientes-cambios';
import { ExpedientesRelaciones } from './expedientes/expedientes-relaciones';

@Injectable()
export class ExpedientesService {
  readonly previewNextCodigo: ExpedientesCodigos['previewNextCodigo'];
  readonly create: ExpedientesCambios['create'];
  readonly findAll: ExpedientesConsultas['findAll'];
  readonly findOne: ExpedientesConsultas['findOne'];
  readonly update: ExpedientesCambios['update'];
  readonly getHistorialNombres: ExpedientesRelaciones['getHistorialNombres'];
  readonly listRelacionados: ExpedientesRelaciones['listRelacionados'];
  readonly addRelacionado: ExpedientesRelaciones['addRelacionado'];
  readonly removeRelacionado: ExpedientesRelaciones['removeRelacionado'];
  readonly remove: ExpedientesCambios['remove'];

  constructor(
    @InjectRepository(Expediente)
    expedienteRepo: Repository<Expediente>,
    alfrescoService: AlfrescoService,
    @Optional() auditoriaService?: AuditoriaService,
    @Optional()
    @InjectRepository(ProyectoHistorialNombre)
    historialNombreRepo?: Repository<ProyectoHistorialNombre>,
    @Optional()
    @InjectRepository(ProyectoRelacionado)
    relacionadoRepo?: Repository<ProyectoRelacionado>,
    @Optional() plantillasService?: PlantillasService,
    @Optional() dataSource?: DataSource,
    @Optional()
    parametrosService?: ParametrosRepositorioService,
  ) {
    const codigos = new ExpedientesCodigos(
      expedienteRepo,
      alfrescoService,
      auditoriaService,
      historialNombreRepo,
      relacionadoRepo,
      plantillasService,
      dataSource,
      parametrosService,
    );
    const consultas = new ExpedientesConsultas(
      expedienteRepo,
      alfrescoService,
      auditoriaService,
      historialNombreRepo,
      relacionadoRepo,
      plantillasService,
      dataSource,
      parametrosService,
    );
    const cambios = new ExpedientesCambios(
      codigos,
      consultas,
      expedienteRepo,
      alfrescoService,
      auditoriaService,
      historialNombreRepo,
      relacionadoRepo,
      plantillasService,
      dataSource,
      parametrosService,
    );
    const relaciones = new ExpedientesRelaciones(
      consultas,
      expedienteRepo,
      alfrescoService,
      auditoriaService,
      historialNombreRepo,
      relacionadoRepo,
      plantillasService,
      dataSource,
      parametrosService,
    );

    this.previewNextCodigo = codigos.previewNextCodigo.bind(codigos);
    this.create = cambios.create.bind(cambios);
    this.findAll = consultas.findAll.bind(consultas);
    this.findOne = consultas.findOne.bind(consultas);
    this.update = cambios.update.bind(cambios);
    this.getHistorialNombres = relaciones.getHistorialNombres.bind(relaciones);
    this.listRelacionados = relaciones.listRelacionados.bind(relaciones);
    this.addRelacionado = relaciones.addRelacionado.bind(relaciones);
    this.removeRelacionado = relaciones.removeRelacionado.bind(relaciones);
    this.remove = cambios.remove.bind(cambios);
  }
}
