import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { CarpetaMetadatosService, SitioConfigService } from '../../repositorio';
import type { PreviewCodigoDinamicoResponse } from '../dto/codificacion.dto';
import { valoresParaCodigo } from '../utils/codificacion-nombres';
import {
  ajustarACamposDeCarpeta,
  buildResponse,
  evaluateInputs,
} from '../utils/codificacion-segmentos';
import {
  type NumeracionSitio,
  siguienteDelSitio,
} from '../utils/correlativo-por-sitio';
import type { FormatoRevisionSitio } from '../utils/revision-siguiente';

export interface CodificacionContextOptions {
  folderId?: string;
  esquemaId?: string;
  siteId?: string;
}

function extractSiteIdFromPath(path?: string | null): string | undefined {
  if (!path) return undefined;
  const match = path.match(/\/Sites\/([^/]+)/i);
  return match?.[1]?.trim() || undefined;
}

@Injectable()
export class CodificacionDinamicaService {
  constructor(
    @Optional()
    private readonly esquemaService?: EsquemaCodificacionService,
    @Optional() private readonly dataSource?: DataSource,
    @Optional()
    private readonly carpetaMetadatosService?: CarpetaMetadatosService,
    @Optional()
    private readonly sitioConfigService?: SitioConfigService,
    @Optional() private readonly alfrescoService?: AlfrescoService,
  ) {}

  private async resolveContext(
    options: CodificacionContextOptions = {},
  ): Promise<{
    esquema: CatEsquemaCodificacion | null;
    siteId?: string;
    claveSitio?: string;
  }> {
    if (!this.esquemaService) {
      return { esquema: null, siteId: options.siteId };
    }

    let resolvedSiteId = options.siteId?.trim() || undefined;
    let camposVisibles: string[] | undefined;

    if (options.folderId && this.carpetaMetadatosService) {
      const folderCfg = await this.carpetaMetadatosService
        .getEffectiveConfig(options.folderId)
        .catch(() => null);
      camposVisibles = folderCfg?.camposVisibles;
      if (!resolvedSiteId) {
        resolvedSiteId = extractSiteIdFromPath(folderCfg?.alfrescoPath);
      }
      // Sin configuración de carpeta, el sitio sale de la ruta en Alfresco.
      if (!resolvedSiteId && this.alfrescoService) {
        const node = await this.alfrescoService
          .getNode(options.folderId)
          .catch(() => null);
        resolvedSiteId = extractSiteIdFromPath(node?.path?.name);
      }
    }

    const sitioConfig =
      resolvedSiteId && this.sitioConfigService
        ? await this.sitioConfigService
            .findRawBySiteId(resolvedSiteId)
            .catch(() => null)
        : null;

    let baseEsquema: CatEsquemaCodificacion | null = null;
    if (options.esquemaId) {
      baseEsquema = await this.esquemaService.findById(options.esquemaId);
    }
    if (!baseEsquema && sitioConfig?.esquemaCodificacionId) {
      baseEsquema = await this.esquemaService.findById(
        sitioConfig.esquemaCodificacionId,
      );
    }
    if (!baseEsquema) {
      baseEsquema = await this.esquemaService.getActivo();
    }

    if (!baseEsquema) {
      return { esquema: null, siteId: resolvedSiteId };
    }

    return {
      esquema: ajustarACamposDeCarpeta(baseEsquema, camposVisibles),
      // Cada sitio lleva su propio contador; el código no cambia.
      claveSitio: resolvedSiteId && `SITE:${resolvedSiteId.toUpperCase()}`,
      siteId: resolvedSiteId,
    };
  }

  private numeracion(
    esquema: CatEsquemaCodificacion,
    valores: Record<string, unknown>,
    siteId: string,
    clave: string,
  ): NumeracionSitio {
    const codigoCon = (n: number) =>
      buildResponse(
        esquema,
        valores,
        String(n).padStart(esquema.digitosCorrelativo, '0'),
        clave,
        [],
      ).codigoBase;
    return { siteId, esquemaId: esquema.id, clave, codigoCon };
  }

  async getEsquemaActivo(
    options: CodificacionContextOptions = {},
  ): Promise<CatEsquemaCodificacion | null> {
    const { esquema } = await this.resolveContext(options);
    return esquema;
  }

  /** Prefijo y dígitos de revisión del formato que aplica a la carpeta. */
  async getFormatoRevisionSitio(
    options: CodificacionContextOptions,
  ): Promise<FormatoRevisionSitio | null> {
    const esquema = await this.getEsquemaActivo(options);
    return esquema
      ? {
          prefijo: esquema.prefijoRevision,
          digitos: esquema.digitosRevision,
        }
      : null;
  }

  async previewDinamico(
    valores: Record<string, unknown> = {},
    options: CodificacionContextOptions = {},
  ): Promise<PreviewCodigoDinamicoResponse> {
    const { esquema, siteId, claveSitio } =
      await this.resolveContext(options);
    if (!esquema) {
      throw new BadRequestException(
        'No existe un esquema de codificación activo configurado en Catálogos.',
      );
    }

    const { claveCorrelativo, faltantes } = evaluateInputs(
      esquema,
      valores,
      options.folderId,
      claveSitio,
    );

    let lastNum = 0;
    if (this.dataSource && faltantes.length === 0) {
      const rows = await this.dataSource.query<
        Array<{ ultimo_numero: number }>
      >(
        `SELECT ultimo_numero
         FROM correlativos_dinamicos
         WHERE esquema_id = $1 AND clave_compuesta = $2`,
        [esquema.id, claveCorrelativo],
      );
      lastNum = rows[0]?.ultimo_numero ?? 0;
    }

    let siguiente = lastNum + 1;
    const codigoValores = await valoresParaCodigo(
      esquema,
      valores,
      this.dataSource,
      siteId,
    );
    if (siteId && this.dataSource && faltantes.length === 0) {
      siguiente = await siguienteDelSitio(
        this.dataSource,
        this.numeracion(esquema, codigoValores, siteId, claveCorrelativo),
        lastNum,
      );
    }

    const correlativo =
      faltantes.length === 0
        ? String(siguiente).padStart(esquema.digitosCorrelativo, '0')
        : 'N'.repeat(esquema.digitosCorrelativo);

    // La numeración se cuenta por código; el nombre solo cambia lo escrito.
    return buildResponse(
      esquema,
      codigoValores,
      correlativo,
      claveCorrelativo,
      faltantes,
    );
  }

  async reservarDinamico(
    valores: Record<string, unknown> = {},
    options: CodificacionContextOptions = {},
  ): Promise<PreviewCodigoDinamicoResponse> {
    const { esquema, siteId, claveSitio } =
      await this.resolveContext(options);
    if (!esquema) {
      throw new BadRequestException(
        'No existe un esquema de codificación activo configurado en Catálogos.',
      );
    }

    const { claveCorrelativo, faltantes } = evaluateInputs(
      esquema,
      valores,
      options.folderId,
      claveSitio,
    );

    if (faltantes.length > 0) {
      throw new BadRequestException(
        `Faltan metadatos obligatorios para generar el código automático: ${faltantes.join(', ')}.`,
      );
    }

    const codigoValores = await valoresParaCodigo(
      esquema,
      valores,
      this.dataSource,
      siteId,
    );
    let nextNum = 1;
    if (this.dataSource) {
      nextNum = await this.dataSource.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO correlativos_dinamicos (esquema_id, clave_compuesta, ultimo_numero)
           VALUES ($1, $2, 0)
           ON CONFLICT (esquema_id, clave_compuesta) DO NOTHING`,
          [esquema.id, claveCorrelativo],
        );

        if (siteId) {
          // El bloqueo evita que dos registros tomen el mismo número.
          const filas = await manager.query<Array<{ ultimo_numero: number }>>(
            `SELECT ultimo_numero FROM correlativos_dinamicos
             WHERE esquema_id = $1 AND clave_compuesta = $2 FOR UPDATE`,
            [esquema.id, claveCorrelativo],
          );
          const numero = await siguienteDelSitio(
            manager,
            this.numeracion(esquema, codigoValores, siteId, claveCorrelativo),
            filas?.[0]?.ultimo_numero ?? 0,
          );
          await manager.query(
            `UPDATE correlativos_dinamicos
             SET ultimo_numero = $3, updated_at = NOW()
             WHERE esquema_id = $1 AND clave_compuesta = $2`,
            [esquema.id, claveCorrelativo, numero],
          );
          return numero;
        }

        // En UPDATE, TypeORM devuelve [filas, cantidadAfectada].
        const [rows] = await manager.query<
          [Array<{ ultimo_numero: number }>, number]
        >(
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
    return buildResponse(
      esquema,
      codigoValores,
      correlativo,
      claveCorrelativo,
      [],
    );
  }
}
