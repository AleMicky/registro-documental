import { resolverAlcance } from '../utils/busqueda-alcance';
import { buscarTextoCompleto } from '../utils/busqueda-fulltext';
import {
  aplicarAlcance,
  aplicarFiltros,
  aplicarPalabrasClave,
  normalizarExtension,
  tieneFiltrosDeMetadatos,
} from '../utils/busqueda-filtros';
import { aplicarMetadatos, limpiarMetadatos } from '../utils/busqueda-metadatos';
import { aplicarTexto } from '../utils/busqueda-texto';
import { combinarResultados } from '../utils/busqueda-resultados';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { CampoSinonimosService } from '../../catalogos/services/campo-sinonimos.service';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import type { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import { Documento } from '../entities/documento.entity';
import type {
  SearchDocumentItem,
  SearchDocumentosResponse,
} from '../types/documentos.types';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { DocumentosAccessService } from './documentos-access.service';

const LIMITE_POR_DEFECTO = 20;

@Injectable()
export class DocumentosBusquedaService {
  private readonly logger = new Logger(DocumentosBusquedaService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly sinonimosService?: CampoSinonimosService,
    @Optional() private readonly estadosService?: EstadosDocumentalesService,
    @Optional() private readonly camposService?: CamposDocumentoService,
  ) {}

  async expandKeywordTerms(rawKeyword: string): Promise<string[]> {
    const clean = rawKeyword.trim();
    if (!clean) return [];
    const normalizedLower = clean.toLowerCase();
    const terms = new Set<string>([clean]);

    if (!this.sinonimosService) return Array.from(terms);

    const catalog = await this.sinonimosService
      .listar('palabrasClave')
      .catch(() => []);

    for (const item of catalog) {
      const nameMatch = item.termino.toLowerCase() === normalizedLower;
      const synMatch = item.sinonimos.some(
        (s) => s.toLowerCase() === normalizedLower,
      );
      if (nameMatch || synMatch) {
        terms.add(item.termino);
        for (const syn of item.sinonimos) terms.add(syn);
      }
    }

    return Array.from(terms);
  }

  async buscar(
    query: BuscarDocumentosQueryDto,
    user: AuthenticatedUser,
  ): Promise<SearchDocumentosResponse> {
    const cleanQuery = query.q?.trim() ?? '';
    const alcance = await resolverAlcance(
      {
        alfrescoService: this.alfrescoService,
        accessService: this.accessService,
      },
      user,
    );
    const { isAdmin, restringidos, userSites } = alcance;

    const { usedFullText, fullTextTruncado, alfrescoMatches } =
      await buscarTextoCompleto(
        { alfrescoService: this.alfrescoService, logger: this.logger },
        cleanQuery,
        isAdmin,
        userSites,
        normalizarExtension(query.extension),
      );

    // Misma regla de visibilidad para ambas fuentes. Sin esto, un documento
    // reservado se listaría como "archivo sin ficha" al no salir en el SQL.
    const ocultos = await this.accessService.getNodosOcultos(
      alfrescoMatches.map((m) => m.id),
      user,
    );
    const visibles = alfrescoMatches.filter((m) => !ocultos.has(m.id));
    const matchedNodeIds = visibles.map((m) => m.id);

    const terminos = query.palabraClave?.trim()
      ? await this.expandKeywordTerms(query.palabraClave)
      : [];
    const vigentes = query.soloVigentes
      ? ((await this.estadosService?.codigosVigentes()) ?? [])
      : [];
    const metadatos = limpiarMetadatos(query.metadatos);
    const campos =
      metadatos.length || cleanQuery
      ? ((await this.camposService?.list(false, 'DOCUMENTO')) ?? [])
      : [];
    const columnas = campos.length
      ? this.documentoRepo.metadata.columns.map((c) => c.propertyName)
      : [];
    const consultaBase = () => {
      const qb = this.documentoRepo
        .createQueryBuilder('documento')
        .leftJoinAndSelect('documento.expediente', 'expediente');
      aplicarAlcance(qb, alcance);
      aplicarFiltros(qb, query, vigentes);
      aplicarPalabrasClave(qb, terminos);
      if (metadatos.length) {
        aplicarMetadatos(qb, metadatos, campos, columnas);
      }
      if (query.expedienteId) {
        qb.andWhere('documento.expedienteId = :expedienteId', {
          expedienteId: query.expedienteId,
        });
      }
      return qb;
    };

    // Primero las coincidencias de texto completo (por relevancia) y después
    // el resto de fichas; la paginación recorre ambas como una sola lista.
    const fichas = matchedNodeIds.length
      ? await consultaBase()
          .andWhere('documento.alfrescoNodeId IN (:...matchedNodeIds)', {
            matchedNodeIds,
          })
          .getMany()
      : [];
    const deps = {
      alfrescoService: this.alfrescoService,
      accessService: this.accessService,
    };
    const contexto = {
      hasMetadataFilters: tieneFiltrosDeMetadatos(query),
      restringidos,
      user,
    };
    const porTexto = combinarResultados(deps, {
      ...contexto,
      alfrescoMatches: visibles,
      dbDocs: fichas,
    });

    const page = query.page ?? 1;
    const limit = query.limit ?? LIMITE_POR_DEFECTO;
    const inicio = (page - 1) * limit;
    const paginaTexto = porTexto.slice(inicio, inicio + limit);
    const faltan = limit - paginaTexto.length;

    const resto = consultaBase()
      .orderBy('documento.updatedAt', 'DESC')
      .addOrderBy('documento.id', 'ASC');
    aplicarTexto(resto, cleanQuery, campos, columnas);
    if (matchedNodeIds.length > 0) {
      resto.andWhere('documento.alfrescoNodeId NOT IN (:...matchedNodeIds)', {
        matchedNodeIds,
      });
    }

    // `take(0)` no limita en TypeORM: si la página ya está llena, solo contar.
    let docs: Documento[] = [];
    let totalResto: number;
    if (faltan > 0) {
      [docs, totalResto] = await resto
        .skip(Math.max(0, inicio - porTexto.length))
        .take(faltan)
        .getManyAndCount();
    } else {
      totalResto = await resto.getCount();
    }

    const total = porTexto.length + totalResto;

    return {
      query: cleanQuery,
      usedFullText,
      fullTextTruncado,
      items: [
        ...paginaTexto,
        ...combinarResultados(deps, {
          ...contexto,
          alfrescoMatches: [],
          dbDocs: docs,
        }),
      ],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
