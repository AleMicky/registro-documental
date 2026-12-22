import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateEspecialidadDto,
  UpdateEspecialidadDto,
} from '../dto/especialidades.dto';
import { CatEspecialidad } from '../entities/cat-especialidad.entity';

@Injectable()
export class EspecialidadesService {
  constructor(
    @InjectRepository(CatEspecialidad)
    private readonly repo: Repository<CatEspecialidad>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloActivos = false, siteId?: string): Promise<CatEspecialidad[]> {
    const cleanSiteId = siteId?.trim();
    const base = soloActivos ? { activo: true } : {};
    return this.repo.find({
      where: cleanSiteId
        ? [
            { ...base, siteId: cleanSiteId },
            { ...base, siteId: IsNull() },
          ]
        : soloActivos
          ? { activo: true }
          : undefined,
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  async create(
    dto: CreateEspecialidadDto,
    user: AuditActor,
  ): Promise<CatEspecialidad> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();
    const siteId = dto.siteId?.trim() || null;
    const siteScope = siteId ?? IsNull();

    const dup = await this.repo.findOne({
      where: [
        { codigo, siteId: siteScope },
        { nombre, siteId: siteScope },
      ],
    });
    if (dup) {
      throw new ConflictException(
        `Ya existe una especialidad con código "${codigo}" o nombre "${nombre}".`,
      );
    }

    const saved = await this.repo.save(
      this.repo.create({
        siteId,
        codigo,
        nombre,
        descripcion: dto.descripcion?.trim() || null,
        orden: dto.orden ?? 0,
        activo: dto.activo ?? true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_ESPECIALIDAD_CREADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });
    return saved;
  }

  async update(
    id: string,
    dto: UpdateEspecialidadDto,
    user: AuditActor,
  ): Promise<CatEspecialidad> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró la especialidad "${id}".`);
    }

    if (dto.nombre !== undefined) {
      const clean = dto.nombre.trim();
      if (clean !== entity.nombre) {
        const dup = await this.repo.findOne({ where: { nombre: clean } });
        if (dup) {
          throw new ConflictException(
            `Ya existe una especialidad con nombre "${clean}".`,
          );
        }
        entity.nombre = clean;
      }
    }
    if (dto.descripcion !== undefined) {
      entity.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.orden !== undefined) entity.orden = dto.orden;
    if (dto.activo !== undefined) entity.activo = dto.activo;
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_ESPECIALIDAD_ACTUALIZADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });
    return saved;
  }

  async delete(id: string, user: AuditActor): Promise<void> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró la especialidad "${id}".`);
    }
    await this.repo.remove(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_ESPECIALIDAD_ELIMINADA',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: `${entity.codigo} - ${entity.nombre}`,
    });
  }
}
