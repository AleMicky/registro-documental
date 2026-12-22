import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { UpsertSitioConfigDto } from '../dto/sitio-config.dto';
import { SitioConfig } from '../entities/sitio-config.entity';
import type {
  SitioConfigDetalle,
  SitioConfigItem,
  SitioCorrelativoItem,
  SitioParametroResuelto,
} from '../types/sitio-config.types';

function cleanNullable(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function sanitizeParametrosMap(
  input?: Record<string, string>,
): Record<string, string> {
  if (!input || typeof input !== 'object') return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(input)) {
    const cleanKey = key.trim().toUpperCase();
    const cleanVal = typeof val === 'string' ? val.trim() : '';
    if (cleanKey && cleanVal) {
      result[cleanKey] = cleanVal;
    }
  }
  return result;
}

function sanitizeEmails(input?: string[]): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  for (const item of input) {
    const clean = item.trim().toLowerCase();
    if (clean) seen.add(clean);
  }
  return [...seen];
}

function toSitioConfigItem(entity: SitioConfig): SitioConfigItem {
  return {
    id: entity.id,
    siteId: entity.siteId,
    documentLibraryNodeId: entity.documentLibraryNodeId,
    esquemaCodificacionId: entity.esquemaCodificacionId,
    correlativoPorSitio: entity.correlativoPorSitio,
    prefijoSitio: entity.prefijoSitio,
    prefijoRevisionOverride: entity.prefijoRevisionOverride,
    digitosCorrelativoOverride: entity.digitosCorrelativoOverride,
    parametrosOverride: entity.parametrosOverride ?? {},
    notificacionesActivas: entity.notificacionesActivas,
    correoRemitente: entity.correoRemitente,
    correosNotificacion: entity.correosNotificacion ?? [],
    alertasRetencionActivas: entity.alertasRetencionActivas,
    diasAvisoRetencion: entity.diasAvisoRetencion,
    notificarSubida: entity.notificarSubida,
    notificarRevision: entity.notificarRevision,
    notificarAprobacion: entity.notificarAprobacion,
    creadoPor: entity.creadoPor,
    actualizadoPor: entity.actualizadoPor,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

@Injectable()
export class SitioConfigService {
  constructor(
    @InjectRepository(SitioConfig)
    private readonly repo: Repository<SitioConfig>,
    private readonly alfrescoService: AlfrescoService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
    @Optional()
    private readonly esquemaService?: EsquemaCodificacionService,
    @Optional() private readonly dataSource?: DataSource,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  async findRawBySiteId(siteId: string): Promise<SitioConfig | null> {
    return this.repo.findOne({ where: { siteId: siteId.trim() } });
  }

  async getConfig(siteId: string): Promise<SitioConfigDetalle> {
    const cleanSiteId = siteId.trim();
    const [existing, site, globalParams, defaultEsquema] = await Promise.all([
      this.repo.findOne({ where: { siteId: cleanSiteId } }),
      this.alfrescoService.getSite(cleanSiteId).catch(() => null),
      this.parametrosService?.list(true).catch(() => []) ?? Promise.resolve([]),
      this.esquemaService?.getActivo().catch(() => null) ??
        Promise.resolve(null),
    ]);

    const overrideMap = existing?.parametrosOverride ?? {};
    const parametrosResueltos: SitioParametroResuelto[] = globalParams.map(
      (param) => {
        const valorSitio = overrideMap[param.clave] ?? null;
        return {
          clave: param.clave,
          categoria: param.categoria,
          descripcion: param.descripcion,
          valorGlobal: param.valor,
          valorSitio,
          valorEfectivo: valorSitio ?? param.valor,
          esOverride: valorSitio !== null,
        };
      },
    );

    const esquemaEfectivo = existing?.esquemaCodificacionId
      ? ((await this.esquemaService
          ?.findById(existing.esquemaCodificacionId)
          .catch(() => null)) ?? defaultEsquema)
      : defaultEsquema;

    return {
      siteId: cleanSiteId,
      documentLibraryNodeId:
        site?.documentLibraryId ?? existing?.documentLibraryNodeId ?? null,
      hasCustomConfig: Boolean(existing),
      config: existing ? toSitioConfigItem(existing) : null,
      esquemaEfectivoId: esquemaEfectivo?.id ?? null,
      esquemaEfectivoNombre: esquemaEfectivo?.nombre ?? null,
      parametrosResueltos,
    };
  }

  async upsertConfig(
    siteId: string,
    dto: UpsertSitioConfigDto,
    user: AuditActor,
  ): Promise<SitioConfigItem> {
    const cleanSiteId = siteId.trim();
    const [existing, site] = await Promise.all([
      this.repo.findOne({ where: { siteId: cleanSiteId } }),
      this.alfrescoService.getSite(cleanSiteId).catch(() => null),
    ]);

    const patch: Partial<SitioConfig> = {
      documentLibraryNodeId:
        site?.documentLibraryId ?? existing?.documentLibraryNodeId ?? null,
    };

    if (dto.esquemaCodificacionId !== undefined) {
      patch.esquemaCodificacionId = dto.esquemaCodificacionId || null;
    }
    if (dto.correlativoPorSitio !== undefined) {
      patch.correlativoPorSitio = dto.correlativoPorSitio;
    }
    if (dto.prefijoSitio !== undefined) {
      patch.prefijoSitio = cleanNullable(dto.prefijoSitio)?.toUpperCase() ?? null;
    }
    if (dto.prefijoRevisionOverride !== undefined) {
      patch.prefijoRevisionOverride =
        cleanNullable(dto.prefijoRevisionOverride)?.toUpperCase() ?? null;
    }
    if (dto.digitosCorrelativoOverride !== undefined) {
      patch.digitosCorrelativoOverride = dto.digitosCorrelativoOverride ?? null;
    }
    if (dto.parametrosOverride !== undefined) {
      patch.parametrosOverride = sanitizeParametrosMap(dto.parametrosOverride);
    }
    if (dto.notificacionesActivas !== undefined) {
      patch.notificacionesActivas = dto.notificacionesActivas;
    }
    if (dto.correoRemitente !== undefined) {
      patch.correoRemitente = cleanNullable(dto.correoRemitente);
    }
    if (dto.correosNotificacion !== undefined) {
      patch.correosNotificacion = sanitizeEmails(dto.correosNotificacion);
    }
    if (dto.alertasRetencionActivas !== undefined) {
      patch.alertasRetencionActivas = dto.alertasRetencionActivas;
    }
    if (dto.diasAvisoRetencion !== undefined) {
      patch.diasAvisoRetencion = dto.diasAvisoRetencion;
    }
    if (dto.notificarSubida !== undefined) {
      patch.notificarSubida = dto.notificarSubida;
    }
    if (dto.notificarRevision !== undefined) {
      patch.notificarRevision = dto.notificarRevision;
    }
    if (dto.notificarAprobacion !== undefined) {
      patch.notificarAprobacion = dto.notificarAprobacion;
    }

    const saved = existing
      ? await this.repo.save(
          Object.assign(existing, patch, buildUpdateAudit(user)),
        )
      : await this.repo.save(
          this.repo.create({
            siteId: cleanSiteId,
            ...patch,
            ...buildCreateAudit(user),
          }),
        );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'SITIO_CONFIG_ACTUALIZADA',
      recursoTipo: 'SITIO',
      recursoId: cleanSiteId,
      recursoNombre: site?.title ?? cleanSiteId,
      detalle: {
        esquemaCodificacionId: saved.esquemaCodificacionId,
        correlativoPorSitio: saved.correlativoPorSitio,
        notificacionesActivas: saved.notificacionesActivas,
      },
    });

    return toSitioConfigItem(saved);
  }

  async resetConfig(siteId: string, user: AuditActor): Promise<void> {
    const cleanSiteId = siteId.trim();
    const existing = await this.repo.findOne({
      where: { siteId: cleanSiteId },
    });
    if (!existing) return;

    await this.repo.remove(existing);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'SITIO_CONFIG_RESTABLECIDA',
      recursoTipo: 'SITIO',
      recursoId: cleanSiteId,
      recursoNombre: cleanSiteId,
    });
  }

  async listCorrelativos(siteId: string): Promise<SitioCorrelativoItem[]> {
    if (!this.dataSource) return [];
    const cleanSiteId = siteId.trim();
    const config = await this.repo.findOne({ where: { siteId: cleanSiteId } });
    const sitePrefix = `SITE:${cleanSiteId.toUpperCase()}`;

    const rows = await this.dataSource.query<
      Array<{
        id: string;
        esquema_id: string;
        esquema_codigo: string;
        esquema_nombre: string;
        clave_compuesta: string;
        ultimo_numero: number;
        updated_at: Date | string;
      }>
    >(
      `SELECT c.id,
              c.esquema_id,
              e.codigo AS esquema_codigo,
              e.nombre AS esquema_nombre,
              c.clave_compuesta,
              c.ultimo_numero,
              c.updated_at
       FROM correlativos_dinamicos c
       INNER JOIN cat_esquemas_codificacion e ON e.id = c.esquema_id
       WHERE c.clave_compuesta LIKE $1
          OR ($2::uuid IS NOT NULL AND c.esquema_id = $2::uuid)
       ORDER BY c.updated_at DESC
       LIMIT 100`,
      [`${sitePrefix}%`, config?.esquemaCodificacionId ?? null],
    );

    return rows.map((row) => ({
      id: row.id,
      esquemaId: row.esquema_id,
      esquemaCodigo: row.esquema_codigo,
      esquemaNombre: row.esquema_nombre,
      claveCompuesta: row.clave_compuesta,
      ultimoNumero: row.ultimo_numero,
      updatedAt:
        row.updated_at instanceof Date
          ? row.updated_at.toISOString()
          : String(row.updated_at),
    }));
  }
}
