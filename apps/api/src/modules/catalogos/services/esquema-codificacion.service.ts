import {
  BadRequestException,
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
  CreateEsquemaCodificacionDto,
  SegmentoCodificacionDto,
  UpdateEsquemaCodificacionDto,
} from '../dto/esquema-codificacion.dto';
import {
  CatEsquemaCodificacion,
  type SegmentoCodificacion,
} from '../entities/cat-esquema-codificacion.entity';
import { ParametrosRepositorioService } from './parametros-repositorio.service';

function normalizeSegmentos(
  raw: SegmentoCodificacionDto[],
): SegmentoCodificacion[] {
  const sorted = [...raw].sort((a, b) => a.orden - b.orden);
  const correlativos = sorted.filter((s) => s.tipo === 'CORRELATIVO');
  if (correlativos.length !== 1) {
    throw new BadRequestException(
      'El esquema de codificación debe incluir exactamente un segmento de tipo CORRELATIVO.',
    );
  }

  return sorted.map((seg, idx) => {
    if (seg.tipo === 'PREFIJO_FIJO' && !seg.valorFijo?.trim()) {
      throw new BadRequestException(
        `El segmento fijo "${seg.etiqueta}" debe definir un valor fijo.`,
      );
    }
    if (seg.tipo === 'METADATO' && !seg.campoClave?.trim()) {
      throw new BadRequestException(
        `El segmento de metadato "${seg.etiqueta}" debe seleccionar un campo.`,
      );
    }
    return {
      orden: idx + 1,
      tipo: seg.tipo,
      etiqueta: seg.etiqueta.trim(),
      valorFijo:
        seg.tipo === 'PREFIJO_FIJO'
          ? seg.valorFijo?.trim().toUpperCase() || null
          : null,
      campoClave:
        seg.tipo === 'METADATO' ? seg.campoClave?.trim() || null : null,
      usaEnCorrelativo:
        seg.tipo === 'METADATO' || seg.tipo === 'GESTION'
          ? Boolean(seg.usaEnCorrelativo)
          : false,
      obligatorio:
        seg.tipo === 'CORRELATIVO' ||
        seg.tipo === 'REVISION' ||
        seg.tipo === 'PREFIJO_FIJO' ||
        seg.tipo === 'GESTION'
          ? true
          : Boolean(seg.obligatorio),
    };
  });
}

@Injectable()
export class EsquemaCodificacionService {
  constructor(
    @InjectRepository(CatEsquemaCodificacion)
    private readonly repo: Repository<CatEsquemaCodificacion>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
  ) {}

  private async getPrefijoRevision(): Promise<string> {
    if (!this.parametrosService) {
      throw new BadRequestException(
        'Debe indicar el prefijo de revisión del esquema.',
      );
    }
    return this.parametrosService.getRequerido('REVISION_PREFIJO');
  }

  list(siteId?: string): Promise<CatEsquemaCodificacion[]> {
    const cleanSiteId = siteId?.trim();
    if (cleanSiteId) {
      return this.repo.find({
        where: [{ siteId: cleanSiteId }, { siteId: IsNull() }],
        order: { esPredeterminado: 'DESC', nombre: 'ASC' },
      });
    }
    return this.repo.find({
      order: { esPredeterminado: 'DESC', nombre: 'ASC' },
    });
  }

  findById(id: string): Promise<CatEsquemaCodificacion | null> {
    return this.repo.findOne({ where: { id, activo: true } });
  }

  async getActivo(): Promise<CatEsquemaCodificacion | null> {
    const predeterminado = await this.repo.findOne({
      where: { activo: true, esPredeterminado: true },
    });
    if (predeterminado) return predeterminado;
    return this.repo.findOne({ where: { activo: true } });
  }

  async create(
    dto: CreateEsquemaCodificacionDto,
    user: AuditActor,
  ): Promise<CatEsquemaCodificacion> {
    const codigo = dto.codigo.trim().toUpperCase().replace(/\s+/g, '_');
    const existing = await this.repo.findOne({ where: { codigo } });
    if (existing) {
      throw new ConflictException(
        `Ya existe un esquema de codificación con código "${codigo}".`,
      );
    }

    const segmentos = normalizeSegmentos(dto.segmentos);
    const saved = await this.repo.save(
      this.repo.create({
        codigo,
        nombre: dto.nombre.trim(),
        descripcion: dto.descripcion?.trim() || null,
        separador: dto.separador?.trim() || '-',
        digitosCorrelativo: dto.digitosCorrelativo ?? 3,
        prefijoRevision:
          dto.prefijoRevision?.trim().toUpperCase() ||
          (await this.getPrefijoRevision()),
        digitosRevision: dto.digitosRevision ?? 2,
        correlativoPorCarpeta: dto.correlativoPorCarpeta ?? false,
        siteId: dto.siteId?.trim() || null,
        segmentos,
        esPredeterminado: false,
        activo: true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'ESQUEMA_CODIFICACION_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} — ${saved.nombre}`,
    });

    return saved;
  }

  async update(
    id: string,
    dto: UpdateEsquemaCodificacionDto,
    user: AuditActor,
  ): Promise<CatEsquemaCodificacion> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Esquema de codificación ${id} no encontrado.`);
    }

    if (dto.nombre !== undefined) existing.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) {
      existing.descripcion = dto.descripcion?.trim() || null;
    }
    if (dto.separador !== undefined) existing.separador = dto.separador.trim();
    if (dto.digitosCorrelativo !== undefined) {
      existing.digitosCorrelativo = dto.digitosCorrelativo;
    }
    if (dto.prefijoRevision !== undefined) {
      existing.prefijoRevision = dto.prefijoRevision.trim().toUpperCase();
    }
    if (dto.digitosRevision !== undefined) {
      existing.digitosRevision = dto.digitosRevision;
    }
    if (dto.correlativoPorCarpeta !== undefined) {
      existing.correlativoPorCarpeta = dto.correlativoPorCarpeta;
    }
    if (dto.segmentos !== undefined) {
      existing.segmentos = normalizeSegmentos(dto.segmentos);
    }

    Object.assign(existing, buildUpdateAudit(user));
    const saved = await this.repo.save(existing);

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'ESQUEMA_CODIFICACION_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
      detalle: {
        separador: saved.separador,
        correlativoPorCarpeta: saved.correlativoPorCarpeta,
        segmentosCount: saved.segmentos.length,
      },
    });

    return saved;
  }

  async setPredeterminado(
    id: string,
    user: AuditActor,
  ): Promise<CatEsquemaCodificacion> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Esquema de codificación ${id} no encontrado.`);
    }

    await this.repo.update({}, { esPredeterminado: false });
    existing.esPredeterminado = true;
    existing.activo = true;
    Object.assign(existing, buildUpdateAudit(user));

    const saved = await this.repo.save(existing);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'ESQUEMA_CODIFICACION_PREDETERMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
    });
    return saved;
  }

  async remove(id: string, user: AuditActor): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Esquema de codificación ${id} no encontrado.`);
    }
    if (existing.esPredeterminado) {
      throw new BadRequestException(
        'No se puede eliminar el esquema predeterminado global. Marca otro como predeterminado primero.',
      );
    }

    await this.repo.delete({ id: existing.id });
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'ESQUEMA_CODIFICACION_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: existing.id,
      recursoNombre: existing.nombre,
    });
  }
}
