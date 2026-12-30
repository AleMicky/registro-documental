import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { AuditoriaService } from '../../auditoria';
import {
  Documento,
} from '../../documentos/entities/documento.entity';
import type {
  CreateTipoDocumentalDto,
  UpdateTipoDocumentalDto,
} from '../dto/tipos-documentales.dto';
import { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';
import type {
  RetencionAlertaItem,
  RetencionAlertasResponse,
  SugerirCodigoResponse,
} from '../types/tipos-documentales.types';

import { EstadosDocumentalesService } from './estados-documentales.service';

/** " minuta,, Minuta , acta de reunión" → "minuta, acta de reunión". */
function limpiarSinonimos(sinonimos?: string): string | null {
  const unicos = new Map(
    (sinonimos ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => [s.toLowerCase(), s]),
  );
  return [...unicos.values()].join(', ') || null;
}

@Injectable()
export class TiposDocumentalesService {
  constructor(
    @InjectRepository(CatTipoDocumental)
    private readonly tipoRepo: Repository<CatTipoDocumental>,
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly estadosService?: EstadosDocumentalesService,
  ) {}

  async listTiposDocumentales(
    soloActivos = false,
    siteId?: string,
  ): Promise<CatTipoDocumental[]> {
    const cleanSiteId = siteId?.trim();
    const base = soloActivos ? { activo: true } : {};
    return this.tipoRepo.find({
      where: cleanSiteId
        ? [
            { ...base, siteId: cleanSiteId },
            { ...base, siteId: IsNull() },
          ]
        : soloActivos
          ? { activo: true }
          : undefined,
      order: { nombre: 'ASC' },
    });
  }

  async createTipoDocumental(
    dto: CreateTipoDocumentalDto,
    actor: string,
  ): Promise<CatTipoDocumental> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();
    const siteId = dto.siteId?.trim() || null;
    const siteScope = siteId ?? IsNull();

    const existing = await this.tipoRepo.findOne({
      where: [
        { codigo, siteId: siteScope },
        { nombre, siteId: siteScope },
      ],
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe un tipo documental con código "${codigo}" o nombre "${nombre}".`,
      );
    }

    const entity = this.tipoRepo.create({
      siteId,
      codigo,
      nombre,
      prefijoCodigo: dto.prefijoCodigo?.trim().toUpperCase() || null,
      descripcion: dto.descripcion?.trim() || null,
      sinonimos: limpiarSinonimos(dto.sinonimos),
      plazoRetencionAnios: dto.plazoRetencionAnios ?? null,
      disposicionFinal: dto.disposicionFinal ?? null,
      activo: dto.activo ?? true,
    });

    const saved = await this.tipoRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_TIPO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
      detalle: {
        plazoRetencionAnios: saved.plazoRetencionAnios,
        disposicionFinal: saved.disposicionFinal,
      },
    });

    return saved;
  }

  async updateTipoDocumental(
    id: string,
    dto: UpdateTipoDocumentalDto,
    actor: string,
  ): Promise<CatTipoDocumental> {
    const tipo = await this.tipoRepo.findOne({ where: { id } });
    if (!tipo) {
      throw new NotFoundException(
        `No se encontró el tipo documental con ID "${id}".`,
      );
    }

    if (dto.nombre !== undefined) {
      const cleanNombre = dto.nombre.trim();
      if (cleanNombre !== tipo.nombre) {
        const dup = await this.tipoRepo.findOne({
          where: { nombre: cleanNombre },
        });
        if (dup) {
          throw new ConflictException(
            `Ya existe otro tipo documental con el nombre "${cleanNombre}".`,
          );
        }
        tipo.nombre = cleanNombre;
      }
    }
    if (dto.prefijoCodigo !== undefined) {
      tipo.prefijoCodigo = dto.prefijoCodigo.trim().toUpperCase() || null;
    }
    if (dto.descripcion !== undefined) {
      tipo.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.sinonimos !== undefined) {
      tipo.sinonimos = limpiarSinonimos(dto.sinonimos);
    }
    if (dto.plazoRetencionAnios !== undefined) {
      tipo.plazoRetencionAnios = dto.plazoRetencionAnios;
    }
    if (dto.disposicionFinal !== undefined) {
      tipo.disposicionFinal = dto.disposicionFinal;
    }
    if (dto.activo !== undefined) {
      tipo.activo = dto.activo;
    }

    const saved = await this.tipoRepo.save(tipo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_TIPO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
      detalle: {
        activo: saved.activo,
        plazoRetencionAnios: saved.plazoRetencionAnios,
        disposicionFinal: saved.disposicionFinal,
      },
    });

    return saved;
  }

  async deleteTipoDocumental(id: string, actor: string): Promise<void> {
    const tipo = await this.tipoRepo.findOne({ where: { id } });
    if (!tipo) {
      throw new NotFoundException(
        `No se encontró el tipo documental con ID "${id}".`,
      );
    }
    await this.tipoRepo.remove(tipo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_TIPO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: tipo.nombre,
    });
  }

  async sugerirCodigo(tipoCodigo: string): Promise<SugerirCodigoResponse> {
    const cleanCode = tipoCodigo.trim().toUpperCase();
    const anio = new Date().getFullYear();

    const tipo = await this.tipoRepo.findOne({ where: { codigo: cleanCode } });
    const prefijo =
      tipo?.prefijoCodigo?.trim().toUpperCase() ||
      cleanCode.slice(0, 4) ||
      'DOC';
    const prefixPattern = `${prefijo}-${anio}-`;

    const existing = await this.documentoRepo
      .createQueryBuilder('doc')
      .select('doc.codigo', 'codigo')
      .where('doc.codigo LIKE :pattern', { pattern: `${prefixPattern}%` })
      .getRawMany<{ codigo: string }>();

    let maxSeq = 0;
    for (const row of existing) {
      const suffix = row.codigo?.slice(prefixPattern.length) ?? '';
      const num = Number.parseInt(suffix, 10);
      if (Number.isFinite(num) && num > maxSeq) {
        maxSeq = num;
      }
    }

    const nextSeq = String(maxSeq + 1).padStart(4, '0');
    return {
      codigoSugerido: `${prefixPattern}${nextSeq}`,
      prefijo,
      anio,
    };
  }

  async getRetencionAlertas(
    diasAnticipacion = 90,
  ): Promise<RetencionAlertasResponse> {
    const tiposConRetencion = await this.tipoRepo.find({
      where: { activo: true },
    });
    const retencionByCodigo = new Map<string, CatTipoDocumental>();
    for (const tipo of tiposConRetencion) {
      if (tipo.plazoRetencionAnios && tipo.plazoRetencionAnios > 0) {
        retencionByCodigo.set(tipo.codigo.toUpperCase(), tipo);
      }
    }

    if (retencionByCodigo.size === 0) {
      return { totalVencidos: 0, totalProximos: 0, items: [] };
    }

    const retirados = (await this.estadosService?.codigosRetirados()) ?? [];
    const docs = await this.documentoRepo.find({
      where: retirados.length ? { estado: Not(In(retirados)) } : {},
      order: { createdAt: 'ASC' },
    });

    const now = Date.now();
    const msPerDay = 86_400_000;
    const items: RetencionAlertaItem[] = [];

    for (const doc of docs) {
      const tipoKey = doc.tipoDocumental?.trim().toUpperCase();
      if (!tipoKey) continue;

      const tipo = retencionByCodigo.get(tipoKey);
      if (!tipo || !tipo.plazoRetencionAnios) continue;

      const createdDate = new Date(doc.createdAt);
      const expirationDate = new Date(createdDate);
      expirationDate.setFullYear(
        expirationDate.getFullYear() + tipo.plazoRetencionAnios,
      );

      const diasRestantes = Math.ceil((expirationDate.getTime() - now) / msPerDay);
      if (diasRestantes > diasAnticipacion) continue;

      items.push({
        documentoId: doc.id,
        codigo: doc.codigo,
        titulo: doc.titulo,
        tipoDocumental: tipo.nombre,
        createdAt: createdDate.toISOString(),
        fechaVencimiento: expirationDate.toISOString(),
        diasRestantes,
        estadoAlerta: diasRestantes <= 0 ? 'VENCIDO' : 'PROXIMO',
        plazoRetencionAnios: tipo.plazoRetencionAnios,
        disposicionFinal: tipo.disposicionFinal,
      });
    }

    items.sort((a, b) => a.diasRestantes - b.diasRestantes);

    return {
      totalVencidos: items.filter((i) => i.estadoAlerta === 'VENCIDO').length,
      totalProximos: items.filter((i) => i.estadoAlerta === 'PROXIMO').length,
      items,
    };
  }
}
