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
  CreatePalabraClaveDto,
  UpdatePalabraClaveDto,
} from '../dto/palabras-clave.dto';
import {
  CatPalabraClave,
  PalabraClaveEstado,
} from '../entities/cat-palabra-clave.entity';

@Injectable()
export class PalabrasClaveService {
  constructor(
    @InjectRepository(CatPalabraClave)
    private readonly repo: Repository<CatPalabraClave>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloActivos = false, siteId?: string): Promise<CatPalabraClave[]> {
    const cleanSiteId = siteId?.trim();
    const base = soloActivos
      ? { activo: true, estado: PalabraClaveEstado.ACTIVO }
      : {};
    return this.repo.find({
      where: cleanSiteId
        ? [
            { ...base, siteId: cleanSiteId },
            { ...base, siteId: IsNull() },
          ]
        : soloActivos
          ? { activo: true, estado: PalabraClaveEstado.ACTIVO }
          : undefined,
      order: { categoria: 'ASC', nombreNormalizado: 'ASC' },
    });
  }

  async create(
    dto: CreatePalabraClaveDto,
    user: AuditActor,
  ): Promise<CatPalabraClave> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombreNormalizado = dto.nombreNormalizado.trim();
    const siteId = dto.siteId?.trim() || null;
    const siteScope = siteId ?? IsNull();

    const dup = await this.repo.findOne({
      where: [
        { codigo, siteId: siteScope },
        { nombreNormalizado, siteId: siteScope },
      ],
    });
    if (dup) {
      throw new ConflictException(
        `Ya existe una palabra clave con código "${codigo}" o nombre "${nombreNormalizado}".`,
      );
    }

    const sinonimos = (dto.sinonimos ?? [])
      .map((s) => s.trim())
      .filter(Boolean);

    const saved = await this.repo.save(
      this.repo.create({
        siteId,
        codigo,
        nombreNormalizado,
        categoria: dto.categoria.trim(),
        sinonimos,
        estado: dto.estado ?? PalabraClaveEstado.ACTIVO,
        observaciones: dto.observaciones?.trim() || null,
        activo: dto.activo ?? true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_PALABRA_CLAVE_CREADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombreNormalizado}`,
    });
    return saved;
  }

  async update(
    id: string,
    dto: UpdatePalabraClaveDto,
    user: AuditActor,
  ): Promise<CatPalabraClave> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró la palabra clave "${id}".`);
    }

    if (dto.nombreNormalizado !== undefined) {
      const clean = dto.nombreNormalizado.trim();
      if (clean !== entity.nombreNormalizado) {
        const dup = await this.repo.findOne({
          where: { nombreNormalizado: clean },
        });
        if (dup) {
          throw new ConflictException(
            `Ya existe una palabra clave con nombre "${clean}".`,
          );
        }
        entity.nombreNormalizado = clean;
      }
    }
    if (dto.categoria !== undefined) entity.categoria = dto.categoria.trim();
    if (dto.sinonimos !== undefined) {
      entity.sinonimos = dto.sinonimos.map((s) => s.trim()).filter(Boolean);
    }
    if (dto.estado !== undefined) entity.estado = dto.estado;
    if (dto.observaciones !== undefined) {
      entity.observaciones = dto.observaciones.trim() || null;
    }
    if (dto.activo !== undefined) entity.activo = dto.activo;
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_PALABRA_CLAVE_ACTUALIZADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombreNormalizado}`,
    });
    return saved;
  }

  async aprobar(id: string, user: AuditActor): Promise<CatPalabraClave> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró la palabra clave "${id}".`);
    }
    entity.estado = PalabraClaveEstado.ACTIVO;
    entity.activo = true;
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_PALABRA_CLAVE_APROBADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombreNormalizado}`,
    });
    return saved;
  }

  async delete(id: string, user: AuditActor): Promise<void> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró la palabra clave "${id}".`);
    }
    await this.repo.remove(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_PALABRA_CLAVE_ELIMINADA',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: `${entity.codigo} - ${entity.nombreNormalizado}`,
    });
  }
}
