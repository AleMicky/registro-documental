import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateMatrizCodificacionDto,
  UpdateMatrizCodificacionDto,
} from '../dto/matriz-codificacion.dto';
import { CatMatrizCodificacion } from '../entities/cat-matriz-codificacion.entity';

@Injectable()
export class MatrizCodificacionService {
  constructor(
    @InjectRepository(CatMatrizCodificacion)
    private readonly repo: Repository<CatMatrizCodificacion>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloVigentes = false): Promise<CatMatrizCodificacion[]> {
    return this.repo.find({
      where: soloVigentes ? { vigente: true } : undefined,
      order: { segmento: 'ASC', codigo: 'ASC' },
    });
  }

  async create(
    dto: CreateMatrizCodificacionDto,
    user: AuditActor,
  ): Promise<CatMatrizCodificacion> {
    const segmento = dto.segmento.trim().toUpperCase();
    const codigo = dto.codigo.trim().toUpperCase();

    const dup = await this.repo.findOne({ where: { segmento, codigo } });
    if (dup) {
      throw new ConflictException(
        `Ya existe una regla en la matriz para ${segmento} / ${codigo}.`,
      );
    }

    const saved = await this.repo.save(
      this.repo.create({
        segmento,
        codigo,
        descripcion: dto.descripcion.trim(),
        reglaAplicacion: dto.reglaAplicacion.trim(),
        responsable: dto.responsable.trim(),
        vigente: dto.vigente ?? true,
        fechaAprobacion: dto.fechaAprobacion ?? null,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'MATRIZ_CODIFICACION_CREADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.segmento} - ${saved.codigo}`,
    });
    return saved;
  }

  async update(
    id: string,
    dto: UpdateMatrizCodificacionDto,
    user: AuditActor,
  ): Promise<CatMatrizCodificacion> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(
        `No se encontró el registro de matriz "${id}".`,
      );
    }

    if (dto.descripcion !== undefined) {
      entity.descripcion = dto.descripcion.trim();
    }
    if (dto.reglaAplicacion !== undefined) {
      entity.reglaAplicacion = dto.reglaAplicacion.trim();
    }
    if (dto.responsable !== undefined) {
      entity.responsable = dto.responsable.trim();
    }
    if (dto.vigente !== undefined) entity.vigente = dto.vigente;
    if (dto.fechaAprobacion !== undefined) {
      entity.fechaAprobacion = dto.fechaAprobacion;
    }
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'MATRIZ_CODIFICACION_ACTUALIZADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.segmento} - ${saved.codigo}`,
    });
    return saved;
  }
}
