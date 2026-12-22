import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type { UpsertParametroRepositorioDto } from '../dto/parametros-repositorio.dto';
import { CatParametroRepositorio } from '../entities/cat-parametro-repositorio.entity';

@Injectable()
export class ParametrosRepositorioService {
  constructor(
    @InjectRepository(CatParametroRepositorio)
    private readonly repo: Repository<CatParametroRepositorio>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloActivos = false): Promise<CatParametroRepositorio[]> {
    return this.repo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { categoria: 'ASC', clave: 'ASC' },
    });
  }

  async getValor(clave: string, fallback: string): Promise<string> {
    const item = await this.repo.findOne({
      where: { clave: clave.trim().toUpperCase(), activo: true },
    });
    return item?.valor?.trim() || fallback;
  }

  async getNumero(clave: string, fallback: number): Promise<number> {
    const raw = await this.getValor(clave, String(fallback));
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }

  async upsert(
    dto: UpsertParametroRepositorioDto,
    user: AuditActor,
  ): Promise<CatParametroRepositorio> {
    const clave = dto.clave.trim().toUpperCase();
    const existing = await this.repo.findOne({ where: { clave } });

    if (existing) {
      existing.valor = dto.valor.trim();
      if (dto.categoria !== undefined) {
        existing.categoria = dto.categoria.trim().toUpperCase();
      }
      if (dto.descripcion !== undefined) {
        existing.descripcion = dto.descripcion.trim() || null;
      }
      if (dto.activo !== undefined) existing.activo = dto.activo;
      Object.assign(existing, buildUpdateAudit(user));

      const saved = await this.repo.save(existing);
      await this.auditoriaService?.registrar({
        usuario: resolveActor(user),
        accion: 'PARAMETRO_REPOSITORIO_ACTUALIZADO',
        recursoTipo: 'CATALOGO',
        recursoId: saved.id,
        recursoNombre: `${saved.clave}=${saved.valor}`,
      });
      return saved;
    }

    const saved = await this.repo.save(
      this.repo.create({
        clave,
        valor: dto.valor.trim(),
        categoria: dto.categoria?.trim().toUpperCase() || 'GENERAL',
        descripcion: dto.descripcion?.trim() || null,
        activo: dto.activo ?? true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'PARAMETRO_REPOSITORIO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.clave}=${saved.valor}`,
    });
    return saved;
  }
}
