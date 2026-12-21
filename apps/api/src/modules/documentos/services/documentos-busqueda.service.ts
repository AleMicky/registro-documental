import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import {
  Documento,
  DocumentoConfidencialidad,
} from '../entities/documento.entity';
import type {
  SearchDocumentItem,
  SearchDocumentosResponse,
} from '../types/documentos.types';
import {
  extractVersionLabel,
  parseMetaFilters,
} from '../utils/documentos.helpers';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosBusquedaService {
  private readonly logger = new Logger(DocumentosBusquedaService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
  ) {}

  async buscar(
    query: BuscarDocumentosQueryDto,
    user: AuthenticatedUser,
  ): Promise<SearchDocumentosResponse> {
    const cleanQuery = query.q?.trim() ?? '';
    const isAdmin = this.alfrescoService.isAppAdmin(user);
    const allowReservada = this.accessService.canReadReservada(user);

    const userSites = isAdmin
      ? []
      : await this.alfrescoService
          .listUserSites(user.username)
          .catch(() => []);

    let usedFullText = false;
    let alfrescoMatches: Array<{
      id: string;
      name: string;
      mimeType: string;
      tamanoBytes: number;
      path: string | null;
      modifiedAt: string | null;
      versionLabel: string;
      shareUrl: string;
    }> = [];

    if (cleanQuery) {
      const escaped = cleanQuery.replace(/['\\]/g, ' ').trim();
      if (escaped) {
        const docLibIds = userSites
          .map((s) => s.documentLibraryId)
          .filter((id): id is string => Boolean(id));

        if (isAdmin || docLibIds.length > 0) {
          let afts = `TYPE:'cm:content' AND (TEXT:'${escaped}' OR @cm\\:name:'*${escaped}*' OR @cm\\:title:'*${escaped}*')`;
          if (!isAdmin && docLibIds.length > 0) {
            const scopeClause = docLibIds
              .map((id) => `ANCESTOR:'workspace://SpacesStore/${id}'`)
              .join(' OR ');
            afts = `(${afts}) AND (${scopeClause})`;
          }

          try {
            const searchRes = await this.alfrescoService.searchNodes({
              query: afts,
              maxItems: 50,
            });
            usedFullText = true;
            alfrescoMatches = searchRes.items
              .filter((node) => node.isFile)
              .map((node) => {
                const fullPath = node.path?.name
                  ? `${node.path.name}/${node.name}`
                  : node.name;
                const siteId =
                  this.alfrescoService.extractSiteIdFromPath(fullPath);
                return {
                  id: node.id,
                  name: node.name,
                  mimeType:
                    node.content?.mimeType || 'application/octet-stream',
                  tamanoBytes: node.content?.sizeInBytes ?? 0,
                  path: fullPath,
                  modifiedAt: node.modifiedAt ?? null,
                  versionLabel: extractVersionLabel(node.properties),
                  shareUrl: this.alfrescoService.buildShareDocumentUrl(
                    node.id,
                    siteId,
                  ),
                };
              });
          } catch (error) {
            this.logger.warn(
              `Búsqueda AFTS en Alfresco falló, usando solo PostgreSQL: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          }
        }
      }
    }

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .orderBy('documento.updatedAt', 'DESC')
      .take(100);

    if (!isAdmin) {
      const sitePathClauses = userSites.map(
        (_, index) => `documento.alfrescoPath LIKE :sitePath${index}`,
      );
      const sitePathParams = Object.fromEntries(
        userSites.map((site, index) => [
          `sitePath${index}`,
          `%/Sites/${site.id}/%`,
        ]),
      );
      if (sitePathClauses.length > 0) {
        qb.andWhere(
          `(documento.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
          { currentUsername: user.username, ...sitePathParams },
        );
      } else {
        qb.andWhere('documento.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }

      if (!allowReservada) {
        qb.andWhere(
          '(documento.confidencialidad IS NULL OR documento.confidencialidad <> :reservada OR documento.creadoPor = :currentUsername)',
          {
            reservada: DocumentoConfidencialidad.RESERVADA,
            currentUsername: user.username,
          },
        );
      }
    }

    if (query.area?.trim()) {
      qb.andWhere('documento.area ILIKE :area', {
        area: `%${query.area.trim()}%`,
      });
    }
    if (query.tipoDocumental?.trim()) {
      qb.andWhere('documento.tipoDocumental = :tipoDocumental', {
        tipoDocumental: query.tipoDocumental.trim(),
      });
    }
    if (query.confidencialidad) {
      qb.andWhere('documento.confidencialidad = :confidencialidad', {
        confidencialidad: query.confidencialidad,
      });
    }
    if (query.estado) {
      qb.andWhere('documento.estado = :estado', { estado: query.estado });
    }
    if (query.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: query.expedienteId,
      });
    }

    const metaFilters = parseMetaFilters(query.meta);
    metaFilters.forEach(([key, val], index) => {
      const keyParam = `metaKey${index}`;
      const valParam = `metaVal${index}`;
      if (val === 'true' || val === 'false') {
        qb.andWhere(`documento.metadatos ->> :${keyParam} = :${valParam}`, {
          [keyParam]: key,
          [valParam]: val,
        });
      } else {
        qb.andWhere(
          `documento.metadatos ->> :${keyParam} ILIKE :${valParam}`,
          {
            [keyParam]: key,
            [valParam]: `%${val}%`,
          },
        );
      }
    });

    const hasMetadataFilters = Boolean(
      query.area?.trim() ||
        query.tipoDocumental?.trim() ||
        query.confidencialidad ||
        query.estado ||
        query.expedienteId ||
        metaFilters.length > 0,
    );

    const matchedNodeIds = alfrescoMatches.map((m) => m.id);
    if (cleanQuery) {
      const term = `%${cleanQuery}%`;
      if (matchedNodeIds.length > 0) {
        qb.andWhere(
          '(documento.alfrescoNodeId IN (:...matchedNodeIds) OR documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.descripcion ILIKE :term OR documento.nombreArchivo ILIKE :term OR CAST(documento.metadatos AS TEXT) ILIKE :term)',
          { matchedNodeIds, term },
        );
      } else {
        qb.andWhere(
          '(documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.descripcion ILIKE :term OR documento.nombreArchivo ILIKE :term OR CAST(documento.metadatos AS TEXT) ILIKE :term)',
          { term },
        );
      }
    }

    const dbDocs = await qb.getMany();
    const docsByNodeId = new Map<string, Documento>(
      dbDocs.map((doc) => [doc.alfrescoNodeId, doc]),
    );

    const results: SearchDocumentItem[] = [];
    const seenNodeIds = new Set<string>();

    for (const match of alfrescoMatches) {
      const doc = docsByNodeId.get(match.id) ?? null;
      if (hasMetadataFilters && !doc) {
        continue;
      }
      if (
        doc &&
        doc.confidencialidad === DocumentoConfidencialidad.RESERVADA &&
        !this.accessService.canReadReservada(user, doc.creadoPor)
      ) {
        continue;
      }
      seenNodeIds.add(match.id);
      results.push({
        alfrescoNodeId: match.id,
        nombreArchivo: doc?.nombreArchivo ?? match.name,
        mimeType: doc?.mimeType ?? match.mimeType,
        tamanoBytes: doc?.tamanoBytes ?? match.tamanoBytes,
        alfrescoPath: doc?.alfrescoPath ?? match.path,
        modifiedAt: match.modifiedAt ?? doc?.updatedAt?.toISOString() ?? null,
        versionLabel: doc?.versionLabel ?? match.versionLabel,
        shareUrl: match.shareUrl,
        hasFicha: Boolean(doc),
        documento: doc,
        source: 'fulltext',
      });
    }

    for (const doc of dbDocs) {
      if (seenNodeIds.has(doc.alfrescoNodeId)) continue;
      const siteId = this.alfrescoService.extractSiteIdFromPath(
        doc.alfrescoPath,
      );
      results.push({
        alfrescoNodeId: doc.alfrescoNodeId,
        nombreArchivo: doc.nombreArchivo,
        mimeType: doc.mimeType,
        tamanoBytes: doc.tamanoBytes,
        alfrescoPath: doc.alfrescoPath,
        modifiedAt: doc.updatedAt?.toISOString() ?? null,
        versionLabel: doc.versionLabel,
        shareUrl: this.alfrescoService.buildShareDocumentUrl(
          doc.alfrescoNodeId,
          siteId,
        ),
        hasFicha: true,
        documento: doc,
        source: 'metadata',
      });
    }

    return {
      query: cleanQuery,
      usedFullText,
      items: results,
      total: results.length,
    };
  }
}
