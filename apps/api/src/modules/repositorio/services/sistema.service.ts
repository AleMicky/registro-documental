import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  AlfrescoAuditDiscoveryService,
  AlfrescoService,
} from '../../../integrations/alfresco';
import { KeycloakAdminService } from '../../../integrations/keycloak';
import { CatalogosService } from '../../catalogos';
import { Documento } from '../../documentos/entities/documento.entity';
import { Expediente } from '../../expedientes/entities/expediente.entity';
import type {
  RepositorioSistemaEstadoResponse,
  SistemaServiceHealth,
  SistemaStorageByTipo,
} from '../types/repositorio.types';

@Injectable()
export class SistemaService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly keycloakAdmin?: KeycloakAdminService,
    @Optional() private readonly catalogosService?: CatalogosService,
    @Optional() private readonly dataSource?: DataSource,
    @Optional()
    @InjectRepository(Documento)
    private readonly documentoRepo?: Repository<Documento>,
    @Optional()
    @InjectRepository(Expediente)
    private readonly expedienteRepo?: Repository<Expediente>,
    @Optional()
    private readonly auditDiscoveryService?: AlfrescoAuditDiscoveryService,
  ) {}

  async getSistemaEstado(): Promise<RepositorioSistemaEstadoResponse> {
    const measure = async <T>(
      fn: () => Promise<T>,
    ): Promise<
      | { ok: true; value: T; latencyMs: number }
      | { ok: false; error: string; latencyMs: number }
    > => {
      const start = Date.now();
      try {
        const value = await fn();
        return { ok: true, value, latencyMs: Date.now() - start };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
          latencyMs: Date.now() - start,
        };
      }
    };

    const [
      pgCheck,
      kcCheck,
      alfCheck,
      osCheck,
      sitesRes,
      trashRes,
      retencionRes,
      discoveryInfo,
    ] = await Promise.all([
      measure(async () => {
        if (!this.dataSource) return { sizeBytes: 0 };
        const rows = (await this.dataSource.query(
          'SELECT pg_database_size(current_database())::bigint AS size_bytes',
        )) as Array<{ size_bytes: string }>;
        return { sizeBytes: Number(rows[0]?.size_bytes ?? 0) };
      }),
      measure(async () => {
        if (!this.keycloakAdmin) {
          return {
            status: 'down' as const,
            message: 'KeycloakAdminService no disponible',
          };
        }
        return this.keycloakAdmin.checkHealth();
      }),
      measure(() => this.alfrescoService.checkHealth()),
      measure(() =>
        this.alfrescoService.searchNodes({
          query: "TYPE:'cm:folder'",
          maxItems: 1,
        }),
      ),
      this.alfrescoService
        .listSites({ maxItems: 200, includeDocumentLibrary: false })
        .catch(() => ({ items: [] })),
      this.alfrescoService
        .listDeletedNodes({ maxItems: 200 })
        .catch(() => ({ items: [] })),
      this.catalogosService
        ? this.catalogosService
            .getRetencionAlertas(90)
            .catch(() => ({ totalVencidos: 0, totalProximos: 0, items: [] }))
        : Promise.resolve({ totalVencidos: 0, totalProximos: 0, items: [] }),
      this.auditDiscoveryService
        ? this.auditDiscoveryService.getDiscoveryInfo().catch(() => null)
        : Promise.resolve(null),
    ]);

    const [totalExpedientes, docTotalsRaw, storageRows] = await Promise.all([
      this.expedienteRepo ? this.expedienteRepo.count().catch(() => 0) : 0,
      this.documentoRepo
        ? this.documentoRepo
            .createQueryBuilder('doc')
            .select('COUNT(*)::int', 'total')
            .addSelect('COALESCE(SUM(doc.tamanoBytes), 0)::bigint', 'bytes')
            .getRawOne<{ total: number; bytes: string }>()
            .catch(() => ({ total: 0, bytes: '0' }))
        : { total: 0, bytes: '0' },
      this.documentoRepo
        ? this.documentoRepo
            .createQueryBuilder('doc')
            .select(
              "COALESCE(NULLIF(TRIM(doc.tipoDocumental), ''), 'Sin tipo')",
              'tipoDocumental',
            )
            .addSelect('COUNT(*)::int', 'documentos')
            .addSelect('COALESCE(SUM(doc.tamanoBytes), 0)::bigint', 'bytes')
            .groupBy(
              "COALESCE(NULLIF(TRIM(doc.tipoDocumental), ''), 'Sin tipo')",
            )
            .orderBy('bytes', 'DESC')
            .limit(10)
            .getRawMany<{
              tipoDocumental: string;
              documentos: number;
              bytes: string;
            }>()
            .catch(() => [])
        : [],
    ]);

    const postgresHealth: SistemaServiceHealth = pgCheck.ok
      ? {
          name: 'PostgreSQL (Aplicación)',
          status: 'up',
          latencyMs: pgCheck.latencyMs,
          message: 'Conexión activa a registro_documental.',
        }
      : {
          name: 'PostgreSQL (Aplicación)',
          status: 'down',
          latencyMs: pgCheck.latencyMs,
          message: pgCheck.error,
        };

    const keycloakHealth: SistemaServiceHealth =
      kcCheck.ok && kcCheck.value.status === 'up'
        ? {
            name: 'Keycloak Admin API',
            status: 'up',
            latencyMs: kcCheck.latencyMs,
            message: kcCheck.value.message ?? 'Conectado a Keycloak.',
          }
        : {
            name: 'Keycloak Admin API',
            status: 'down',
            latencyMs: kcCheck.latencyMs,
            message: kcCheck.ok
              ? (kcCheck.value.message ?? 'Keycloak no disponible.')
              : kcCheck.error,
          };

    const alfrescoHealth: SistemaServiceHealth =
      alfCheck.ok && alfCheck.value.status === 'up'
        ? {
            name: 'Alfresco Repository',
            status: 'up',
            latencyMs: alfCheck.latencyMs,
            message: alfCheck.value.message ?? 'Repositorio operativo.',
          }
        : {
            name: 'Alfresco Repository',
            status: 'down',
            latencyMs: alfCheck.latencyMs,
            message: alfCheck.ok
              ? (alfCheck.value.message ?? 'Alfresco no disponible.')
              : alfCheck.error,
          };

    const opensearchHealth: SistemaServiceHealth = osCheck.ok
      ? {
          name: 'OpenSearch / Índice AFTS',
          status: 'up',
          latencyMs: osCheck.latencyMs,
          message: `Índice operativo (${osCheck.value.pagination.totalItems ?? osCheck.value.items.length} carpeta(s) indexadas).`,
        }
      : {
          name: 'OpenSearch / Índice AFTS',
          status: 'degraded',
          latencyMs: osCheck.latencyMs,
          message: osCheck.error,
        };

    const papeleraBytes = trashRes.items.reduce(
      (sum, item) => sum + (item.content?.sizeInBytes ?? 0),
      0,
    );

    const storageByTipo: SistemaStorageByTipo[] = storageRows.map((row) => ({
      tipoDocumental: row.tipoDocumental,
      documentos: Number(row.documentos) || 0,
      bytes: Number(row.bytes) || 0,
    }));

    return {
      checkedAt: new Date().toISOString(),
      services: {
        postgres: postgresHealth,
        keycloak: keycloakHealth,
        alfresco: alfrescoHealth,
        opensearch: opensearchHealth,
      },
      metrics: {
        databaseSizeBytes: pgCheck.ok ? pgCheck.value.sizeBytes : 0,
        totalSitios: sitesRes.items.length,
        totalExpedientes,
        totalDocumentos: Number(docTotalsRaw?.total ?? 0),
        totalBytesDocumentos: Number(docTotalsRaw?.bytes ?? 0),
        papeleraCount: trashRes.items.length,
        papeleraBytes,
        retencionVencidos: retencionRes.totalVencidos,
        retencionProximos: retencionRes.totalProximos,
      },
      storageByTipo,
      discovery: discoveryInfo,
    };
  }
}
