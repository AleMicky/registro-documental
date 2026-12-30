import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { buildPaginatedResponse, type PaginatedResponse } from '../../common';
import type { ListAuditoriaQueryDto } from './dto/auditoria.dto';
import { AuditoriaLog } from './entities/auditoria-log.entity';

export interface RegistrarAuditoriaInput {
  usuario: string;
  accion: string;
  recursoTipo: string;
  recursoId?: string | null;
  recursoNombre?: string | null;
  detalle?: Record<string, unknown> | null;
  /** Nodos de Alfresco cuya fecha de modificación cambió con la acción. */
  nodosModificados?: (string | null | undefined)[];
  ip?: string | null;
}

@Injectable()
export class AuditoriaService {
  private readonly logger = new Logger(AuditoriaService.name);

  constructor(
    @InjectRepository(AuditoriaLog)
    private readonly auditoriaRepo: Repository<AuditoriaLog>,
  ) {}

  async registrar(input: RegistrarAuditoriaInput): Promise<void> {
    const nodos = [...new Set(input.nodosModificados?.filter(Boolean))];
    try {
      const entity = this.auditoriaRepo.create({
        usuario: input.usuario?.trim() || 'sistema',
        accion: input.accion.trim(),
        recursoTipo: input.recursoTipo.trim(),
        recursoId: input.recursoId ?? null,
        recursoNombre: input.recursoNombre ?? null,
        detalle: nodos.length
          ? { ...input.detalle, nodosModificados: nodos }
          : (input.detalle ?? null),
        ip: input.ip ?? null,
      });
      await this.auditoriaRepo.save(entity);
    } catch (error) {
      this.logger.warn(
        `No se pudo registrar auditoría (${input.accion}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async findAll(
    query: ListAuditoriaQueryDto,
  ): Promise<PaginatedResponse<AuditoriaLog>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const qb = this.auditoriaRepo
      .createQueryBuilder('log')
      .orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.usuario?.trim()) {
      qb.andWhere('log.usuario ILIKE :usuario', {
        usuario: `%${query.usuario.trim()}%`,
      });
    }
    if (query.accion?.trim()) {
      qb.andWhere('log.accion = :accion', { accion: query.accion.trim() });
    }
    if (query.recursoTipo?.trim()) {
      qb.andWhere('log.recursoTipo = :recursoTipo', {
        recursoTipo: query.recursoTipo.trim(),
      });
    }
    if (query.desde) {
      qb.andWhere('log.createdAt >= :desde', { desde: query.desde });
    }
    if (query.hasta) {
      qb.andWhere('log.createdAt <= :hasta', { hasta: query.hasta });
    }

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResponse(data, total, page, limit);
  }

  async findRecent(limit = 8): Promise<AuditoriaLog[]> {
    try {
      return await this.auditoriaRepo.find({
        order: { createdAt: 'DESC' },
        take: limit,
      });
    } catch {
      return [];
    }
  }

  async exportCsv(query: ListAuditoriaQueryDto): Promise<string> {
    const qb = this.auditoriaRepo
      .createQueryBuilder('log')
      .orderBy('log.createdAt', 'DESC')
      .take(10_000);

    if (query.usuario?.trim()) {
      qb.andWhere('log.usuario ILIKE :usuario', {
        usuario: `%${query.usuario.trim()}%`,
      });
    }
    if (query.accion?.trim()) {
      qb.andWhere('log.accion = :accion', { accion: query.accion.trim() });
    }
    if (query.recursoTipo?.trim()) {
      qb.andWhere('log.recursoTipo = :recursoTipo', {
        recursoTipo: query.recursoTipo.trim(),
      });
    }
    if (query.desde) {
      qb.andWhere('log.createdAt >= :desde', { desde: query.desde });
    }
    if (query.hasta) {
      qb.andWhere('log.createdAt <= :hasta', { hasta: query.hasta });
    }

    const rows = await qb.getMany();
    const escapeCsv = (value: string): string => {
      const safe = value.replaceAll('"', '""');
      return /[",\r\n]/.test(safe) ? `"${safe}"` : safe;
    };

    const header = [
      'Fecha',
      'Usuario',
      'Accion',
      'Recurso',
      'RecursoID',
      'RecursoNombre',
      'Detalle',
    ].join(',');

    const lines = rows.map((row) =>
      [
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
        row.usuario,
        row.accion,
        row.recursoTipo,
        row.recursoId ?? '',
        row.recursoNombre ?? '',
        row.detalle ? JSON.stringify(row.detalle) : '',
      ]
        .map((field) => escapeCsv(String(field)))
        .join(','),
    );

    return `\uFEFF${[header, ...lines].join('\r\n')}`;
  }
}
