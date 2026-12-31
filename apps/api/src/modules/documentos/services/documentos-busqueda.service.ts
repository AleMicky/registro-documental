import { prepararConsulta } from '../utils/busqueda-consulta';
import { tieneFiltrosDeMetadatos } from '../utils/busqueda-filtros';
import { separarTerminos } from '../utils/busqueda-terminos';
import { aplicarTexto } from '../utils/busqueda-texto';
import {
  aplicarOrden,
  compararResultados,
  intercalar,
} from '../utils/busqueda-orden';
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
import type { SearchDocumentosResponse } from '../types/documentos.types';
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
    const {
      texto: cleanQuery,
      restringidos,
      usedFullText,
      fullTextFallo,
      fullTextTruncado,
      coincidencias: visibles,
      campos,
      columnas,
      construir: consultaBase,
    } = await prepararConsulta(
      {
        documentoRepo: this.documentoRepo,
        alfrescoService: this.alfrescoService,
        accessService: this.accessService,
        estadosService: this.estadosService,
        camposService: this.camposService,
        expandirPalabraClave: (termino) => this.expandKeywordTerms(termino),
        logger: this.logger,
      },
      query,
      user,
    );
    const matchedNodeIds = visibles.map((m) => m.id);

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
    const orden = query.orden ?? 'relevancia';
    const comparar = compararResultados(orden);
    porTexto.sort(comparar);
    // Con otro orden las dos listas se mezclan: hace falta el principio de ambas.
    const mezclar = orden !== 'relevancia' && porTexto.length > 0;
    const paginaTexto = porTexto.slice(inicio, inicio + limit);
    const faltan = mezclar ? inicio + limit : limit - paginaTexto.length;
    const saltar = mezclar ? 0 : Math.max(0, inicio - porTexto.length);

    const resto = consultaBase();
    aplicarOrden(resto, orden);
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
        .skip(saltar)
        .take(faltan)
        .getManyAndCount();
    } else {
      totalResto = await resto.getCount();
    }

    const total = porTexto.length + totalResto;
    const porFicha = combinarResultados(deps, {
      ...contexto,
      alfrescoMatches: [],
      dbDocs: docs,
    });

    return {
      query: cleanQuery,
      terminos: separarTerminos(cleanQuery),
      usedFullText,
      fullTextFallo,
      fullTextTruncado,
      items: mezclar
        ? intercalar(porTexto, porFicha, comparar).slice(inicio, inicio + limit)
        : [...paginaTexto, ...porFicha],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
