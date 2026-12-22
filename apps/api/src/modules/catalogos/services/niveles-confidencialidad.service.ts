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
  CreateNivelConfidencialidadDto,
  UpdateNivelConfidencialidadDto,
} from '../dto/niveles-confidencialidad.dto';
import { CatNivelConfidencialidad } from '../entities/cat-nivel-confidencialidad.entity';

@Injectable()
export class NivelesConfidencialidadService {
  constructor(
    @InjectRepository(CatNivelConfidencialidad)
    private readonly repo: Repository<CatNivelConfidencialidad>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloActivos = false): Promise<CatNivelConfidencialidad[]> {
    return this.repo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  async create(
    dto: CreateNivelConfidencialidadDto,
    user: AuditActor,
  ): Promise<CatNivelConfidencialidad> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();

    const dup = await this.repo.findOne({ where: [{ codigo }, { nombre }] });
    if (dup) {
      throw new ConflictException(
        `Ya existe un nivel de confidencialidad con código "${codigo}" o nombre "${nombre}".`,
      );
    }

    const saved = await this.repo.save(
      this.repo.create({
        codigo,
        nombre,
        descripcion: dto.descripcion?.trim() || null,
        orden: dto.orden ?? 0,
        requiereAutorizacionEspecial:
          dto.requiereAutorizacionEspecial ?? false,
        colorVariant: dto.colorVariant?.trim() || 'secondary',
        activo: dto.activo ?? true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_CONFIDENCIALIDAD_CREADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });
    return saved;
  }

  async update(
    id: string,
    dto: UpdateNivelConfidencialidadDto,
    user: AuditActor,
  ): Promise<CatNivelConfidencialidad> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(
        `No se encontró el nivel de confidencialidad "${id}".`,
      );
    }

    if (dto.nombre !== undefined) entity.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) {
      entity.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.orden !== undefined) entity.orden = dto.orden;
    if (dto.requiereAutorizacionEspecial !== undefined) {
      entity.requiereAutorizacionEspecial = dto.requiereAutorizacionEspecial;
    }
    if (dto.colorVariant !== undefined) {
      entity.colorVariant = dto.colorVariant.trim();
    }
    if (dto.activo !== undefined) entity.activo = dto.activo;
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_CONFIDENCIALIDAD_ACTUALIZADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });
    return saved;
  }
}
