import { buscarTextoCompleto } from '../utils/busqueda-fulltext';
import {
  aplicarAlcance,
  aplicarFiltros,
  tieneFiltrosDeMetadatos,
} from '../utils/busqueda-filtros';
import { combinarResultados } from '../utils/busqueda-resultados';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { PalabrasClaveService } from '../../catalogos/services/palabras-clave.service';
import type { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import { Documento } from '../entities/documento.entity';
import type {
  SearchDocumentItem,
  SearchDocumentosResponse,
} from '../types/documentos.types';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosBusquedaService {
  private readonly logger = new Logger(DocumentosBusquedaService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly palabrasClaveService?: PalabrasClaveService,
  ) {}

  async expandKeywordTerms(rawKeyword: string): Promise<string[]> {
    const clean = rawKeyword.trim();
    if (!clean) return [];
    const normalizedLower = clean.toLowerCase();
    const terms = new Set<string>([clean]);

    if (!this.palabrasClaveService) return Array.from(terms);

    const catalog = await this.palabrasClaveService.list(true).catch(() => []);

    for (const item of catalog) {
      const nameMatch =
        item.nombreNormalizado.toLowerCase() === normalizedLower;
      const synMatch = (item.sinonimos ?? []).some(
        (s) => s.toLowerCase() === normalizedLower,
      );
      if (nameMatch || synMatch) {
        terms.add(item.nombreNormalizado);
        for (const syn of item.sinonimos ?? []) {
          if (syn.trim()) terms.add(syn.trim());
        }
      }
    }

    return Array.from(terms);
  }

  async buscar(
    query: BuscarDocumentosQueryDto,
    user: AuthenticatedUser,
  ): Promise<SearchDocumentosResponse> {
    const cleanQuery = query.q?.trim() ?? '';
    const isAdmin = this.alfrescoService.isAppAdmin(user);
    const restringidos = this.accessService.canReadReservada(user)
      ? []
      : await this.accessService.getNivelesRestringidos();

    const userSites = isAdmin
      ? []
      : await this.alfrescoService.listUserSites(user.username).catch(() => []);

    const { usedFullText, alfrescoMatches } = await buscarTextoCompleto(
      { alfrescoService: this.alfrescoService, logger: this.logger },
      cleanQuery,
      isAdmin,
      userSites,
    );

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .orderBy('documento.updatedAt', 'DESC')
      .take(100);

    aplicarAlcance(qb, { isAdmin, userSites, restringidos, user });
    aplicarFiltros(qb, query);
    if (query.palabraClave?.trim()) {
      const expandedTerms = await this.expandKeywordTerms(query.palabraClave);
      if (expandedTerms.length > 0) {
        const kwClauses = expandedTerms.map(
          (_, idx) => `documento.palabrasClave::text ILIKE :kwTerm${idx}`,
        );
        const kwParams = Object.fromEntries(
          expandedTerms.map((term, idx) => [`kwTerm${idx}`, `%${term}%`]),
        );
        qb.andWhere(`(${kwClauses.join(' OR ')})`, kwParams);
      }
    }
    if (query.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: query.expedienteId,
      });
    }

    const hasMetadataFilters = tieneFiltrosDeMetadatos(query);

    const matchedNodeIds = alfrescoMatches.map((m) => m.id);
    if (cleanQuery) {
      const term = `%${cleanQuery}%`;
      if (matchedNodeIds.length > 0) {
        qb.andWhere(
          '(documento.alfrescoNodeId IN (:...matchedNodeIds) OR documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.descripcion ILIKE :term OR documento.nombreArchivo ILIKE :term)',
          { matchedNodeIds, term },
        );
      } else {
        qb.andWhere(
          '(documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.descripcion ILIKE :term OR documento.nombreArchivo ILIKE :term)',
          { term },
        );
      }
    }

    const dbDocs = await qb.getMany();

    const results = combinarResultados(
      {
        alfrescoService: this.alfrescoService,
        accessService: this.accessService,
      },
      { alfrescoMatches, dbDocs, hasMetadataFilters, restringidos, user },
    );

    return {
      query: cleanQuery,
      usedFullText,
      items: results,
      total: results.length,
    };
  }
}
