import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuditoriaService } from '../../auditoria';
import type {
  AjustarContadorCorrelativoDto,
  CreateCorrelativoSerieDto,
  PreviewCorrelativoQueryDto,
  UpdateCorrelativoSerieDto,
} from '../dto/correlativos.dto';
import { CatCorrelativoContador } from '../entities/cat-correlativo-contador.entity';
import {
  CatCorrelativoSerie,
  CorrelativoEntidad,
  CorrelativoReinicio,
} from '../entities/cat-correlativo-serie.entity';
import { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';
import type {
  CorrelativoEmitResult,
  CorrelativoPreviewResponse,
  CorrelativoSerieWithCounter,
} from '../types/correlativos.types';

@Injectable()
export class CorrelativosService {
  constructor(
    @InjectRepository(CatCorrelativoSerie)
    private readonly serieRepo: Repository<CatCorrelativoSerie>,
    @InjectRepository(CatCorrelativoContador)
    private readonly contadorRepo: Repository<CatCorrelativoContador>,
    @InjectRepository(CatTipoDocumental)
    private readonly tipoRepo: Repository<CatTipoDocumental>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  private resolvePeriodo(
    reinicio: CorrelativoReinicio,
    now = new Date(),
  ): number {
    return reinicio === CorrelativoReinicio.ANUAL ? now.getFullYear() : 0;
  }

  formatCorrelativo(
    formato: string,
    params: {
      prefijo: string;
      sigla?: string | null;
      anio: number;
      mes: number;
      seq: number;
    },
  ): string {
    const cleanPrefijo = params.prefijo.trim().toUpperCase();
    const cleanSigla = params.sigla?.trim().toUpperCase() ?? '';
    const mesStr = String(params.mes).padStart(2, '0');

    let result = formato
      .replace(/\{PREFIJO\}/g, cleanPrefijo)
      .replace(/\{SIGLA\}/g, cleanSigla)
      .replace(/\{ANIO\}/g, String(params.anio))
      .replace(/\{MES\}/g, mesStr)
      .replace(/\{SEQ(?::([2-8]))?\}/g, (_match, digits?: string) => {
        const pad = digits ? Number(digits) : 4;
        return String(params.seq).padStart(pad, '0');
      });

    // Limpiar separadores duplicados o sobrantes si {SIGLA} estaba vacío
    result = result
      .replace(/-{2,}/g, '-')
      .replace(/\/{2,}/g, '/')
      .replace(/^-+|-+$/g, '')
      .replace(/^\/+|\/+$/g, '');

    return result;
  }

  private async resolveMatchingSerie(params: {
    entidad: CorrelativoEntidad;
    tipoDocumental?: string | null;
  }): Promise<CatCorrelativoSerie | null> {
    let tipoId: string | null = null;
    if (
      params.entidad === CorrelativoEntidad.DOCUMENTO &&
      params.tipoDocumental?.trim()
    ) {
      const cleanTipo = params.tipoDocumental.trim().toUpperCase();
      const tipo = await this.tipoRepo.findOne({ where: { codigo: cleanTipo } });
      tipoId = tipo?.id ?? null;
    }

    const activeSeries = await this.serieRepo.find({
      where: { entidad: params.entidad, activo: true },
      relations: { tipoDocumental: true },
    });

    if (activeSeries.length === 0) {
      return null;
    }

    // Prioridad: (Tipo específico) > (Global de entidad)
    return (
      (tipoId
        ? activeSeries.find((s) => s.tipoDocumentalId === tipoId)
        : undefined) ??
      activeSeries.find((s) => s.tipoDocumentalId === null) ??
      null
    );
  }

  private toCorrelativoSerieWithCounter(
    serie: CatCorrelativoSerie,
    stats: {
      periodoActual: number;
      ultimoNumero: number;
      proximoNumero: number;
      proximoCodigo: string;
    },
  ): CorrelativoSerieWithCounter {
    return {
      id: serie.id,
      nombre: serie.nombre,
      entidad: serie.entidad,
      tipoDocumentalId: serie.tipoDocumentalId,
      tipoDocumental: serie.tipoDocumental,
      prefijo: serie.prefijo,
      formato: serie.formato,
      reinicio: serie.reinicio,
      numeroInicial: serie.numeroInicial,
      autoAsignar: serie.autoAsignar,
      permitirManual: serie.permitirManual,
      activo: serie.activo,
      createdAt: serie.createdAt,
      updatedAt: serie.updatedAt,
      ...stats,
    };
  }

  async listCorrelativosSeries(): Promise<CorrelativoSerieWithCounter[]> {
    const series = await this.serieRepo.find({
      relations: { tipoDocumental: true },
      order: { entidad: 'ASC', nombre: 'ASC' },
    });

    const now = new Date();
    const anio = now.getFullYear();
    const mes = now.getMonth() + 1;

    const contadores = await this.contadorRepo.find();
    const counterByKey = new Map<string, number>();
    for (const c of contadores) {
      counterByKey.set(`${c.serieId}:${c.periodo}`, c.ultimoNumero);
    }

    return series.map((serie) => {
      const periodoActual = this.resolvePeriodo(serie.reinicio, now);
      const existingCounter = counterByKey.get(`${serie.id}:${periodoActual}`);
      const ultimoNumero = existingCounter ?? 0;
      const proximoNumero =
        existingCounter !== undefined ? existingCounter + 1 : serie.numeroInicial;

      const proximoCodigo = this.formatCorrelativo(serie.formato, {
        prefijo: serie.prefijo,
        sigla: null,
        anio,
        mes,
        seq: proximoNumero,
      });

      return this.toCorrelativoSerieWithCounter(serie, {
        periodoActual,
        ultimoNumero,
        proximoNumero,
        proximoCodigo,
      });
    });
  }

  async createCorrelativoSerie(
    dto: CreateCorrelativoSerieDto,
    actor = 'admin',
  ): Promise<CorrelativoSerieWithCounter> {
    const tipoDocumentalId =
      dto.entidad === CorrelativoEntidad.EXPEDIENTE
        ? null
        : (dto.tipoDocumentalId ?? null);

    if (tipoDocumentalId) {
      const tipo = await this.tipoRepo.findOne({ where: { id: tipoDocumentalId } });
      if (!tipo) {
        throw new NotFoundException(
          `No se encontró el tipo documental con ID "${tipoDocumentalId}".`,
        );
      }
    }

    const dup = await this.serieRepo.findOne({
      where: {
        entidad: dto.entidad,
        tipoDocumentalId: tipoDocumentalId ?? IsNull(),
      },
    });
    if (dup) {
      throw new ConflictException(
        'Ya existe una serie correlativa configurada para exactamente esa combinación de entidad y tipo documental.',
      );
    }

    const entity = this.serieRepo.create({
      nombre: dto.nombre.trim(),
      entidad: dto.entidad,
      tipoDocumentalId,
      prefijo: dto.prefijo.trim().toUpperCase(),
      formato: dto.formato.trim(),
      reinicio: dto.reinicio ?? CorrelativoReinicio.ANUAL,
      numeroInicial: dto.numeroInicial ?? 1,
      autoAsignar: dto.autoAsignar ?? true,
      permitirManual: dto.permitirManual ?? true,
      activo: dto.activo ?? true,
    });

    const saved = await this.serieRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.nombre} (${saved.formato})`,
      detalle: {
        entidad: saved.entidad,
        prefijo: saved.prefijo,
        reinicio: saved.reinicio,
      },
    });

    const list = await this.listCorrelativosSeries();
    const hydrated = list.find((s) => s.id === saved.id);
    if (hydrated) return hydrated;

    const now = new Date();
    const periodoActual = this.resolvePeriodo(saved.reinicio, now);
    return this.toCorrelativoSerieWithCounter(saved, {
      periodoActual,
      ultimoNumero: 0,
      proximoNumero: saved.numeroInicial,
      proximoCodigo: this.formatCorrelativo(saved.formato, {
        prefijo: saved.prefijo,
        anio: now.getFullYear(),
        mes: now.getMonth() + 1,
        seq: saved.numeroInicial,
      }),
    });
  }

  async updateCorrelativoSerie(
    id: string,
    dto: UpdateCorrelativoSerieDto,
    actor = 'admin',
  ): Promise<CorrelativoSerieWithCounter> {
    const serie = await this.serieRepo.findOne({ where: { id } });
    if (!serie) {
      throw new NotFoundException(
        `No se encontró la serie correlativa con ID "${id}".`,
      );
    }

    const nextTipoId =
      serie.entidad === CorrelativoEntidad.EXPEDIENTE
        ? null
        : dto.tipoDocumentalId !== undefined
          ? (dto.tipoDocumentalId ?? null)
          : serie.tipoDocumentalId;

    if (nextTipoId !== serie.tipoDocumentalId) {
      if (nextTipoId) {
        const tipo = await this.tipoRepo.findOne({ where: { id: nextTipoId } });
        if (!tipo) {
          throw new NotFoundException(
            `No se encontró el tipo documental con ID "${nextTipoId}".`,
          );
        }
      }
      const dup = await this.serieRepo.findOne({
        where: {
          entidad: serie.entidad,
          tipoDocumentalId: nextTipoId ?? IsNull(),
        },
      });
      if (dup && dup.id !== serie.id) {
        throw new ConflictException(
          'Ya existe otra serie correlativa para esa combinación de ámbito.',
        );
      }
      serie.tipoDocumentalId = nextTipoId;
    }

    if (dto.nombre !== undefined) serie.nombre = dto.nombre.trim();
    if (dto.prefijo !== undefined) {
      serie.prefijo = dto.prefijo.trim().toUpperCase();
    }
    if (dto.formato !== undefined) serie.formato = dto.formato.trim();
    if (dto.reinicio !== undefined) serie.reinicio = dto.reinicio;
    if (dto.numeroInicial !== undefined) {
      serie.numeroInicial = dto.numeroInicial;
    }
    if (dto.autoAsignar !== undefined) serie.autoAsignar = dto.autoAsignar;
    if (dto.permitirManual !== undefined) {
      serie.permitirManual = dto.permitirManual;
    }
    if (dto.activo !== undefined) serie.activo = dto.activo;

    const saved = await this.serieRepo.save(serie);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.nombre} (${saved.formato})`,
      detalle: {
        activo: saved.activo,
        autoAsignar: saved.autoAsignar,
        permitirManual: saved.permitirManual,
      },
    });

    const list = await this.listCorrelativosSeries();
    const hydrated = list.find((s) => s.id === saved.id);
    if (hydrated) return hydrated;

    const now = new Date();
    const periodoActual = this.resolvePeriodo(saved.reinicio, now);
    return this.toCorrelativoSerieWithCounter(saved, {
      periodoActual,
      ultimoNumero: 0,
      proximoNumero: saved.numeroInicial,
      proximoCodigo: this.formatCorrelativo(saved.formato, {
        prefijo: saved.prefijo,
        anio: now.getFullYear(),
        mes: now.getMonth() + 1,
        seq: saved.numeroInicial,
      }),
    });
  }

  async ajustarContadorCorrelativo(
    id: string,
    dto: AjustarContadorCorrelativoDto,
    actor = 'admin',
  ): Promise<CorrelativoSerieWithCounter> {
    const serie = await this.serieRepo.findOne({ where: { id } });
    if (!serie) {
      throw new NotFoundException(
        `No se encontró la serie correlativa con ID "${id}".`,
      );
    }

    const now = new Date();
    const periodo =
      serie.reinicio === CorrelativoReinicio.CONTINUO
        ? 0
        : (dto.periodo ?? now.getFullYear());

    await this.contadorRepo.query(
      `INSERT INTO cat_correlativos_contadores (serie_id, periodo, ultimo_numero, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (serie_id, periodo)
       DO UPDATE SET ultimo_numero = $3, updated_at = NOW()`,
      [serie.id, periodo, dto.ultimoNumero],
    );

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_AJUSTADO',
      recursoTipo: 'CATALOGO',
      recursoId: serie.id,
      recursoNombre: serie.nombre,
      detalle: { periodo, ultimoNumero: dto.ultimoNumero },
    });

    const list = await this.listCorrelativosSeries();
    const hydrated = list.find((s) => s.id === serie.id);
    if (!hydrated) {
      throw new NotFoundException('No se pudo recargar la serie correlativa.');
    }
    return hydrated;
  }

  async deleteCorrelativoSerie(id: string, actor = 'admin'): Promise<void> {
    const serie = await this.serieRepo.findOne({ where: { id } });
    if (!serie) {
      throw new NotFoundException(
        `No se encontró la serie correlativa con ID "${id}".`,
      );
    }
    await this.serieRepo.remove(serie);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: serie.nombre,
    });
  }

  async previewCorrelativo(
    query: PreviewCorrelativoQueryDto,
  ): Promise<CorrelativoPreviewResponse> {
    const entidad = query.entidad ?? CorrelativoEntidad.DOCUMENTO;
    const serie = await this.resolveMatchingSerie({
      entidad,
      tipoDocumental: query.tipoDocumental,
    });

    if (!serie) {
      return {
        hasSerie: false,
        serieId: null,
        serieNombre: null,
        formato: null,
        proximoCodigo: null,
        autoAsignar: false,
        permitirManual: true,
      };
    }

    const now = new Date();
    const periodo = this.resolvePeriodo(serie.reinicio, now);
    const contador = await this.contadorRepo.findOne({
      where: { serieId: serie.id, periodo },
    });
    const nextSeq = contador ? contador.ultimoNumero + 1 : serie.numeroInicial;

    const proximoCodigo = this.formatCorrelativo(serie.formato, {
      prefijo: serie.prefijo,
      sigla: null,
      anio: now.getFullYear(),
      mes: now.getMonth() + 1,
      seq: nextSeq,
    });

    return {
      hasSerie: true,
      serieId: serie.id,
      serieNombre: serie.nombre,
      formato: serie.formato,
      proximoCodigo,
      autoAsignar: serie.autoAsignar,
      permitirManual: serie.permitirManual,
    };
  }

  async resolverCodigoParaCreacion(params: {
    entidad: CorrelativoEntidad;
    codigoManual?: string | null;
    tipoDocumental?: string | null;
  }): Promise<{ codigo: string | null; emitido: CorrelativoEmitResult | null }> {
    const manual = params.codigoManual?.trim() || null;

    const serie = await this.resolveMatchingSerie({
      entidad: params.entidad,
      tipoDocumental: params.tipoDocumental,
    });

    if (!serie) {
      return { codigo: manual, emitido: null };
    }

    if (manual) {
      if (!serie.permitirManual) {
        throw new BadRequestException(
          `La serie correlativa "${serie.nombre}" exige asignación automática y no permite ingresar códigos manuales.`,
        );
      }
      return { codigo: manual, emitido: null };
    }

    if (!serie.autoAsignar) {
      return { codigo: null, emitido: null };
    }

    const now = new Date();
    const periodo = this.resolvePeriodo(serie.reinicio, now);

    const rows = (await this.contadorRepo.query(
      `INSERT INTO cat_correlativos_contadores (serie_id, periodo, ultimo_numero, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (serie_id, periodo)
       DO UPDATE SET ultimo_numero = cat_correlativos_contadores.ultimo_numero + 1, updated_at = NOW()
       RETURNING ultimo_numero`,
      [serie.id, periodo, serie.numeroInicial],
    )) as Array<{ ultimo_numero: number | string }>;

    const numero = Number(rows[0]?.ultimo_numero ?? serie.numeroInicial);
    const codigo = this.formatCorrelativo(serie.formato, {
      prefijo: serie.prefijo,
      sigla: null,
      anio: now.getFullYear(),
      mes: now.getMonth() + 1,
      seq: numero,
    });

    return {
      codigo,
      emitido: {
        serieId: serie.id,
        serieNombre: serie.nombre,
        codigo,
        numero,
        periodo,
      },
    };
  }
}
