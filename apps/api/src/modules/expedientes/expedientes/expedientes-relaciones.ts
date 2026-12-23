import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { buildCreateAudit } from '../../../common';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { PlantillasService } from '../../catalogos/services/plantillas.service';
import type { RelacionarProyectoDto } from '../dto/expediente.dto';
import { Expediente } from '../entities/expediente.entity';
import { ProyectoHistorialNombre } from '../entities/proyecto-historial-nombre.entity';
import { ProyectoRelacionado } from '../entities/proyecto-relacionado.entity';
import { ExpedientesBase } from './expedientes.base';
import { ExpedientesConsultas } from './expedientes-consultas';

export class ExpedientesRelaciones extends ExpedientesBase {
  constructor(
    private readonly consultas: ExpedientesConsultas,
    expedienteRepo: Repository<Expediente>,
    alfrescoService: AlfrescoService,
    auditoriaService?: AuditoriaService,
    historialNombreRepo?: Repository<ProyectoHistorialNombre>,
    relacionadoRepo?: Repository<ProyectoRelacionado>,
    plantillasService?: PlantillasService,
    dataSource?: DataSource,
    parametrosService?: ParametrosRepositorioService,
  ) {
    super(
      expedienteRepo,
      alfrescoService,
      auditoriaService,
      historialNombreRepo,
      relacionadoRepo,
      plantillasService,
      dataSource,
      parametrosService,
    );
  }

  async getHistorialNombres(id: string): Promise<ProyectoHistorialNombre[]> {
    await this.consultas.findOne(id);
    if (!this.historialNombreRepo) return [];
    return this.historialNombreRepo.find({
      where: { expedienteId: id },
      order: { createdAt: 'DESC' },
    });
  }

  async listRelacionados(id: string): Promise<ProyectoRelacionado[]> {
    await this.consultas.findOne(id);
    if (!this.relacionadoRepo) return [];
    return this.relacionadoRepo.find({
      where: [{ proyectoId: id }, { proyectoRelacionadoId: id }],
      relations: { proyecto: true, proyectoRelacionado: true },
      order: { createdAt: 'DESC' },
    });
  }

  async addRelacionado(
    id: string,
    dto: RelacionarProyectoDto,
    user: AuthenticatedUser,
  ): Promise<ProyectoRelacionado> {
    if (id === dto.proyectoRelacionadoId) {
      throw new BadRequestException(
        'Un proyecto no puede relacionarse consigo mismo.',
      );
    }
    const [origen, destino] = await Promise.all([
      this.consultas.findOne(id),
      this.consultas.findOne(dto.proyectoRelacionadoId),
    ]);

    if (!this.relacionadoRepo) {
      throw new BadRequestException(
        'Repositorio de proyectos relacionados no disponible.',
      );
    }

    const existing = await this.relacionadoRepo.findOne({
      where: [
        { proyectoId: origen.id, proyectoRelacionadoId: destino.id },
        { proyectoId: destino.id, proyectoRelacionadoId: origen.id },
      ],
    });
    if (existing) {
      throw new ConflictException(
        `Los proyectos "${origen.codigo}" y "${destino.codigo}" ya están relacionados.`,
      );
    }

    const saved = await this.relacionadoRepo.save(
      this.relacionadoRepo.create({
        proyectoId: origen.id,
        proyectoRelacionadoId: destino.id,
        tipoRelacion: dto.tipoRelacion?.trim() || null,
        descripcion: dto.descripcion?.trim() || null,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PROYECTO_RELACIONADO_CREADO',
      recursoTipo: 'EXPEDIENTE',
      recursoId: origen.id,
      recursoNombre: `${origen.codigo} <-> ${destino.codigo}`,
      detalle: { tipoRelacion: saved.tipoRelacion },
    });

    return saved;
  }

  async removeRelacionado(
    id: string,
    relacionadoId: string,
    user: AuthenticatedUser,
  ): Promise<void> {
    if (!this.relacionadoRepo) return;
    const relation = await this.relacionadoRepo.findOne({
      where: [
        { proyectoId: id, proyectoRelacionadoId: relacionadoId },
        { proyectoId: relacionadoId, proyectoRelacionadoId: id },
      ],
    });
    if (!relation) {
      throw new NotFoundException(
        'No se encontró la relación entre los proyectos indicados.',
      );
    }
    await this.relacionadoRepo.remove(relation);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'PROYECTO_RELACIONADO_ELIMINADO',
      recursoTipo: 'EXPEDIENTE',
      recursoId: id,
      recursoNombre: `${id} <-> ${relacionadoId}`,
    });
  }
}
