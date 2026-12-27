import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { AlfrescoService } from '../../integrations/alfresco';
import { AuditoriaService, type AuditoriaLog } from '../auditoria';
import type { AuthenticatedUser } from '../auth';
import {
  Documento,
  DocumentoConfidencialidad,
} from '../documentos/entities/documento.entity';
import { DocumentosAccessService } from '../documentos/services/documentos-access.service';
import {
  Expediente,
  ExpedienteEstado,
} from '../expedientes/entities/expediente.entity';

export interface DashboardCountItem {
  key: string;
  count: number;
}

export interface DashboardResumenResponse {
  totals: {
    expedientes: number;
    documentos: number;
    documentosActivos: number;
    tamanoTotalBytes: number;
  };
  expedientesPorEstado: DashboardCountItem[];
  documentosPorConfidencialidad: DashboardCountItem[];
  documentosPorTipo: DashboardCountItem[];
  recentDocumentos: Array<{
    id: string;
    codigo: string | null;
    titulo: string;
    nombreArchivo: string;
    tipoDocumental: string | null;
    confidencialidad: DocumentoConfidencialidad | string | null;
    estado: string;
    versionLabel: string;
    creadoPor: string;
    createdAt: Date;
  }>;
  recentAuditoria: AuditoriaLog[];
}
import { EstadosDocumentalesService } from '../catalogos/services/estados-documentales.service';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Expediente)
    private readonly expedienteRepo: Repository<Expediente>,
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly auditoriaService: AuditoriaService,
    private readonly accessService: DocumentosAccessService,
    private readonly estadosService: EstadosDocumentalesService,
  ) {}

  async getResumen(user: AuthenticatedUser): Promise<DashboardResumenResponse> {
    const isAdmin = this.alfrescoService.isAppAdmin(user);
    const userSites = isAdmin
      ? []
      : await this.alfrescoService.listUserSites(user.username).catch(() => []);

    const applyScope = <
      T extends {
        andWhere: (sql: string, params?: Record<string, unknown>) => T;
      },
    >(
      qb: T,
      alias: string,
    ): T => {
      if (isAdmin) return qb;
      const sitePathClauses = userSites.map(
        (_, index) => `${alias}.alfrescoPath LIKE :sitePath${index}`,
      );
      const sitePathParams = Object.fromEntries(
        userSites.map((site, index) => [
          `sitePath${index}`,
          `%/Sites/${site.id}/%`,
        ]),
      );
      if (sitePathClauses.length > 0) {
        qb.andWhere(
          `(${alias}.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
          { currentUsername: user.username, ...sitePathParams },
        );
      } else {
        qb.andWhere(`${alias}.creadoPor = :currentUsername`, {
          currentUsername: user.username,
        });
      }
      return qb;
    };

    const restringidos = this.accessService.canReadReservada(user)
      ? []
      : await this.accessService.getNivelesRestringidos();
    const soloVisibles = (qb: SelectQueryBuilder<Documento>) =>
      restringidos.length === 0
        ? qb
        : qb.andWhere(
            '(documento.confidencialidad IS NULL OR documento.confidencialidad NOT IN (:...restringidos) OR documento.creadoPor = :propietario)',
            { restringidos, propietario: user.username },
          );

    const retirados = await this.estadosService.codigosRetirados();
    const filtroActivos = retirados.length
      ? ' FILTER (WHERE documento.estado NOT IN (:...retirados))'
      : '';

    const [
      expEstadoRows,
      docTotalsRaw,
      docConfRows,
      docTipoRows,
      recentDocs,
      recentAuditoria,
    ] = await Promise.all([
      applyScope(
        this.expedienteRepo
          .createQueryBuilder('expediente')
          .select('expediente.estado', 'key')
          .addSelect('COUNT(*)::int', 'count')
          .groupBy('expediente.estado'),
        'expediente',
      ).getRawMany<{ key: string; count: number }>(),

      applyScope(
        this.documentoRepo
          .createQueryBuilder('documento')
          .select('COUNT(*)::int', 'total')
          .addSelect(
            `COUNT(*)${filtroActivos}::int`,
            'activos',
          )
          .setParameter('retirados', retirados)
          .addSelect(
            'COALESCE(SUM(documento.tamanoBytes), 0)::bigint',
            'bytes',
          ),
        'documento',
      ).getRawOne<{ total: number; activos: number; bytes: string }>(),

      applyScope(
        this.documentoRepo
          .createQueryBuilder('documento')
          .select(
            "COALESCE(documento.confidencialidad, 'SIN_CLASIFICAR')",
            'key',
          )
          .addSelect('COUNT(*)::int', 'count')
          .groupBy("COALESCE(documento.confidencialidad, 'SIN_CLASIFICAR')"),
        'documento',
      ).getRawMany<{ key: string; count: number }>(),

      applyScope(
        this.documentoRepo
          .createQueryBuilder('documento')
          .select(
            "COALESCE(NULLIF(TRIM(documento.tipoDocumental), ''), 'Sin tipo')",
            'key',
          )
          .addSelect('COUNT(*)::int', 'count')
          .groupBy(
            "COALESCE(NULLIF(TRIM(documento.tipoDocumental), ''), 'Sin tipo')",
          )
          .orderBy('count', 'DESC')
          .limit(6),
        'documento',
      ).getRawMany<{ key: string; count: number }>(),

      soloVisibles(
        applyScope(
          this.documentoRepo
            .createQueryBuilder('documento')
            .orderBy('documento.createdAt', 'DESC')
            .take(8),
          'documento',
        ),
      ).getMany(),

      isAdmin ? this.auditoriaService.findRecent(8) : Promise.resolve([]),
    ]);

    const expByEstadoMap = new Map(
      expEstadoRows.map((row) => [row.key, Number(row.count) || 0]),
    );
    const expedientesPorEstado: DashboardCountItem[] = Object.values(
      ExpedienteEstado,
    ).map((estado) => ({
      key: estado,
      count: expByEstadoMap.get(estado) ?? 0,
    }));

    const totalExpedientes = expedientesPorEstado.reduce(
      (sum, item) => sum + item.count,
      0,
    );

    return {
      totals: {
        expedientes: totalExpedientes,
        documentos: Number(docTotalsRaw?.total ?? 0),
        documentosActivos: Number(docTotalsRaw?.activos ?? 0),
        tamanoTotalBytes: Number(docTotalsRaw?.bytes ?? 0),
      },
      expedientesPorEstado,
      documentosPorConfidencialidad: docConfRows.map((row) => ({
        key: row.key,
        count: Number(row.count) || 0,
      })),
      documentosPorTipo: docTipoRows.map((row) => ({
        key: row.key,
        count: Number(row.count) || 0,
      })),
      recentDocumentos: recentDocs.map((doc) => ({
        id: doc.id,
        codigo: doc.codigo,
        titulo: doc.titulo,
        nombreArchivo: doc.nombreArchivo,
        tipoDocumental: doc.tipoDocumental,
        confidencialidad: doc.confidencialidad,
        estado: doc.estado,
        versionLabel: doc.versionLabel,
        creadoPor: doc.creadoPor,
        createdAt: doc.createdAt,
      })),
      recentAuditoria,
    };
  }
}
