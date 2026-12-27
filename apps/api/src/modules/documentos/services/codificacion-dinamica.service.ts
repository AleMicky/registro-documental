import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { CarpetaMetadatosService, SitioConfigService } from '../../repositorio';
import type { SitioConfig } from '../../repositorio';
import type { PreviewCodigoDinamicoResponse } from '../dto/codificacion.dto';
import { valoresParaCodigo } from '../utils/codificacion-nombres';
import { buildResponse, evaluateInputs } from '../utils/codificacion-segmentos';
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
    sitioConfig: SitioConfig | null;
    siteId?: string;
  }> {
    if (!this.esquemaService) {
      return { esquema: null, sitioConfig: null, siteId: options.siteId };
    }

    let resolvedSiteId = options.siteId?.trim() || undefined;
    let folderEsquemaId: string | null = null;

    if (options.folderId && this.carpetaMetadatosService) {
      const folderCfg = await this.carpetaMetadatosService
        .getEffectiveConfig(options.folderId)
        .catch(() => null);
      if (folderCfg?.esquemaCodificacionId) {
        folderEsquemaId = folderCfg.esquemaCodificacionId;
      }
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
    if (!baseEsquema && folderEsquemaId) {
      baseEsquema = await this.esquemaService.findById(folderEsquemaId);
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
      return { esquema: null, sitioConfig, siteId: resolvedSiteId };
    }

    const effectiveEsquema: CatEsquemaCodificacion = sitioConfig
      ? ({
          ...baseEsquema,
          prefijoRevision:
            sitioConfig.prefijoRevisionOverride || baseEsquema.prefijoRevision,
          digitosCorrelativo:
            sitioConfig.digitosCorrelativoOverride ??
            baseEsquema.digitosCorrelativo,
        } as CatEsquemaCodificacion)
      : baseEsquema;

    return {
      esquema: effectiveEsquema,
      sitioConfig,
      siteId: resolvedSiteId,
    };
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
    const { esquema, sitioConfig, siteId } = await this.resolveContext(options);
    if (!esquema) {
      throw new BadRequestException(
        'No existe un esquema de codificación activo configurado en Catálogos.',
      );
    }

    const { claveCorrelativo, faltantes } = evaluateInputs(
      esquema,
      valores,
      options.folderId,
      sitioConfig?.correlativoPorSitio ? siteId : undefined,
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

    const correlativo =
      faltantes.length === 0
        ? String(lastNum + 1).padStart(esquema.digitosCorrelativo, '0')
        : 'N'.repeat(esquema.digitosCorrelativo);

    // La numeración se cuenta por código; el nombre solo cambia lo escrito.
    return buildResponse(
      esquema,
      await valoresParaCodigo(esquema, valores, this.dataSource, siteId),
      correlativo,
      claveCorrelativo,
      faltantes,
    );
  }

  async reservarDinamico(
    valores: Record<string, unknown> = {},
    options: CodificacionContextOptions = {},
  ): Promise<PreviewCodigoDinamicoResponse> {
    const { esquema, sitioConfig, siteId } = await this.resolveContext(options);
    if (!esquema) {
      throw new BadRequestException(
        'No existe un esquema de codificación activo configurado en Catálogos.',
      );
    }

    const { claveCorrelativo, faltantes } = evaluateInputs(
      esquema,
      valores,
      options.folderId,
      sitioConfig?.correlativoPorSitio ? siteId : undefined,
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
    return buildResponse(esquema, await valoresParaCodigo(esquema, valores, this.dataSource, siteId), correlativo, claveCorrelativo, []);
  }
}
