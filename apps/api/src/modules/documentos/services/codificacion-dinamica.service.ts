import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  CatEsquemaCodificacion,
  SegmentoCodificacion,
} from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { CarpetaMetadatosService } from '../../repositorio';
import type {
  PreviewCodigoDinamicoResponse,
  SegmentoResueltoItem,
} from '../dto/codificacion.dto';

export interface CodificacionContextOptions {
  folderId?: string;
  esquemaId?: string;
}

function normalizeCodeToken(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  return String(raw)
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '');
}

@Injectable()
export class CodificacionDinamicaService {
  constructor(
    @Optional()
    private readonly esquemaService?: EsquemaCodificacionService,
    @Optional() private readonly dataSource?: DataSource,
    @Optional()
    private readonly carpetaMetadatosService?: CarpetaMetadatosService,
  ) {}

  async getEsquemaActivo(
    options: CodificacionContextOptions = {},
  ): Promise<CatEsquemaCodificacion | null> {
    if (!this.esquemaService) return null;

    if (options.esquemaId) {
      const explicit = await this.esquemaService.findById(options.esquemaId);
      if (explicit) return explicit;
    }

    if (options.folderId && this.carpetaMetadatosService) {
      const folderCfg = await this.carpetaMetadatosService
        .getEffectiveConfig(options.folderId)
        .catch(() => null);
      if (folderCfg?.esquemaCodificacionId) {
        const byFolder = await this.esquemaService.findById(
          folderCfg.esquemaCodificacionId,
        );
        if (byFolder) return byFolder;
      }
    }

    return this.esquemaService.getActivo();
  }

  async previewDinamico(
    valores: Record<string, unknown> = {},
    options: CodificacionContextOptions = {},
  ): Promise<PreviewCodigoDinamicoResponse> {
    const esquema = await this.getEsquemaActivo(options);
    if (!esquema) {
      throw new BadRequestException(
        'No existe un esquema de codificación activo configurado en Catálogos.',
      );
    }

    const { claveCorrelativo, faltantes } = this.evaluateInputs(
      esquema,
      valores,
      options.folderId,
    );

    let lastNum = 0;
    if (this.dataSource && faltantes.length === 0) {
      const rows = await this.dataSource.query<Array<{ ultimo_numero: number }>>(
        `SELECT ultimo_numero
         FROM correlativos_dinamicos
         WHERE esquema_id = $1 AND clave_compuesta = $2`,
        [esquema.id, claveCorrelativo],
      );
      lastNum = rows[0]?.ultimo_numero ?? 0;
    }

    const correlativo =
      faltantes.length === 0
        ? String(lastNum + 1).padStart(esquema.digitosCorrelativo, '0')
        : 'N'.repeat(esquema.digitosCorrelativo);

    return this.buildResponse(
      esquema,
      valores,
      correlativo,
      claveCorrelativo,
      faltantes,
    );
  }

  async reservarDinamico(
    valores: Record<string, unknown> = {},
    options: CodificacionContextOptions = {},
  ): Promise<PreviewCodigoDinamicoResponse> {
    const esquema = await this.getEsquemaActivo(options);
    if (!esquema) {
      throw new BadRequestException(
        'No existe un esquema de codificación activo configurado en Catálogos.',
      );
    }

    const { claveCorrelativo, faltantes } = this.evaluateInputs(
      esquema,
      valores,
      options.folderId,
    );

    if (faltantes.length > 0) {
      throw new BadRequestException(
        `Faltan metadatos obligatorios para generar el código automático: ${faltantes.join(', ')}.`,
      );
    }

    let nextNum = 1;
    if (this.dataSource) {
      nextNum = await this.dataSource.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO correlativos_dinamicos (esquema_id, clave_compuesta, ultimo_numero)
           VALUES ($1, $2, 0)
           ON CONFLICT (esquema_id, clave_compuesta) DO NOTHING`,
          [esquema.id, claveCorrelativo],
        );

        const rows = await manager.query<Array<{ ultimo_numero: number }>>(
          `UPDATE correlativos_dinamicos
           SET ultimo_numero = ultimo_numero + 1, updated_at = NOW()
           WHERE esquema_id = $1 AND clave_compuesta = $2
           RETURNING ultimo_numero`,
          [esquema.id, claveCorrelativo],
        );
        return rows[0]?.ultimo_numero ?? 1;
      });
    }

    const correlativo = String(nextNum).padStart(
      esquema.digitosCorrelativo,
      '0',
    );
    return this.buildResponse(
      esquema,
      valores,
      correlativo,
      claveCorrelativo,
      [],
    );
  }

  private evaluateInputs(
    esquema: CatEsquemaCodificacion,
    valores: Record<string, unknown>,
    folderId?: string,
  ): { claveCorrelativo: string; faltantes: string[] } {
    const sorted = [...esquema.segmentos].sort((a, b) => a.orden - b.orden);
    const keyParts: string[] = [];
    const faltantes: string[] = [];

    if (esquema.correlativoPorCarpeta && folderId) {
      keyParts.push(`FOLDER:${folderId.trim()}`);
    }

    for (const seg of sorted) {
      if (seg.tipo === 'METADATO') {
        const token = seg.campoClave
          ? normalizeCodeToken(valores[seg.campoClave])
          : '';
        if (!token && seg.obligatorio) {
          faltantes.push(seg.etiqueta);
        }
        if (seg.usaEnCorrelativo) {
          keyParts.push(token || '_');
        }
      }
    }

    return {
      claveCorrelativo: keyParts.length > 0 ? keyParts.join('|') : 'GLOBAL',
      faltantes,
    };
  }

  private buildResponse(
    esquema: CatEsquemaCodificacion,
    valores: Record<string, unknown>,
    correlativo: string,
    claveCorrelativo: string,
    faltantes: string[],
  ): PreviewCodigoDinamicoResponse {
    const sorted = [...esquema.segmentos].sort((a, b) => a.orden - b.orden);
    const revision = `${esquema.prefijoRevision}${'0'.repeat(esquema.digitosRevision)}`;
    const segmentosResueltos: SegmentoResueltoItem[] = [];
    const baseParts: string[] = [];
    const fullParts: string[] = [];

    for (const seg of sorted) {
      if (seg.tipo === 'PREFIJO_FIJO') {
        const val = normalizeCodeToken(seg.valorFijo) || 'PRE';
        segmentosResueltos.push({
          orden: seg.orden,
          tipo: seg.tipo,
          etiqueta: seg.etiqueta,
          campoClave: null,
          valor: val,
          completo: true,
          obligatorio: true,
          usaEnCorrelativo: false,
        });
        baseParts.push(val);
        fullParts.push(val);
      } else if (seg.tipo === 'METADATO') {
        const token = seg.campoClave
          ? normalizeCodeToken(valores[seg.campoClave])
          : '';
        const placeholder = seg.campoClave?.toUpperCase().slice(0, 6) || 'CAMPO';
        segmentosResueltos.push({
          orden: seg.orden,
          tipo: seg.tipo,
          etiqueta: seg.etiqueta,
          campoClave: seg.campoClave ?? null,
          valor: token || placeholder,
          completo: Boolean(token),
          obligatorio: seg.obligatorio,
          usaEnCorrelativo: seg.usaEnCorrelativo,
        });
        if (token || seg.obligatorio) {
          baseParts.push(token || placeholder);
          fullParts.push(token || placeholder);
        }
      } else if (seg.tipo === 'CORRELATIVO') {
        segmentosResueltos.push({
          orden: seg.orden,
          tipo: seg.tipo,
          etiqueta: seg.etiqueta,
          campoClave: null,
          valor: correlativo,
          completo: faltantes.length === 0,
          obligatorio: true,
          usaEnCorrelativo: false,
        });
        baseParts.push(correlativo);
        fullParts.push(correlativo);
      } else if (seg.tipo === 'REVISION') {
        segmentosResueltos.push({
          orden: seg.orden,
          tipo: seg.tipo,
          etiqueta: seg.etiqueta,
          campoClave: null,
          valor: revision,
          completo: true,
          obligatorio: true,
          usaEnCorrelativo: false,
        });
        fullParts.push(revision);
      }
    }

    return {
      esquemaId: esquema.id,
      esquemaNombre: esquema.nombre,
      correlativoPorCarpeta: Boolean(esquema.correlativoPorCarpeta),
      separador: esquema.separador,
      codigoBase: baseParts.join(esquema.separador),
      revision,
      codigoCompleto: fullParts.join(esquema.separador),
      correlativo,
      claveCorrelativo,
      segmentosResueltos,
      faltantes,
      listoParaGenerar: faltantes.length === 0,
    };
  }
}
