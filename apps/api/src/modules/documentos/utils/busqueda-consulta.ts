import type { Logger } from '@nestjs/common';
import type { Repository, SelectQueryBuilder } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import type { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import type { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import type { Documento } from '../entities/documento.entity';
import type { DocumentosAccessService } from '../services/documentos-access.service';
import { resolverAlcance } from './busqueda-alcance';
import {
  aplicarAlcance,
  aplicarFiltros,
  aplicarPalabrasClave,
  normalizarExtensiones,
} from './busqueda-filtros';
import { buscarTextoCompleto, type ResultadoTextoCompleto } from './busqueda-fulltext';
import { aplicarMetadatos, limpiarMetadatos } from './busqueda-metadatos';
import { listarSitiosVisibles } from './busqueda-sitios';

export interface DependenciasConsulta {
  documentoRepo: Repository<Documento>;
  alfrescoService: AlfrescoService;
  accessService: DocumentosAccessService;
  logger: Logger;
  estadosService?: EstadosDocumentalesService;
  camposService?: CamposDocumentoService;
  expandirPalabraClave?: (termino: string) => Promise<string[]>;
}

const SIN_ALFRESCO: ResultadoTextoCompleto = {
  usedFullText: false,
  fullTextFallo: false,
  fullTextTruncado: false,
  alfrescoMatches: [],
};

/**
 * Resuelve una vez alcance, texto completo y catálogo. La búsqueda y los
 * conteos parten de aquí para que sus cifras coincidan.
 */
export async function prepararConsulta(
  deps: DependenciasConsulta,
  query: BuscarDocumentosQueryDto,
  user: AuthenticatedUser,
  /** Sin texto, incluir también los archivos que aún no tienen ficha. */
  listarArchivos = false,
) {
  const texto = query.q?.trim() ?? '';
  const enAlfresco = Boolean(texto) || listarArchivos;
  const alcance = await resolverAlcance(deps, user);

  // Con un sitio elegido, Alfresco busca solo dentro de su biblioteca.
  const sitios =
    query.sitio && enAlfresco
      ? (await listarSitiosVisibles(deps.alfrescoService, alcance)).filter(
          (s) => s.id === query.sitio,
        )
      : alcance.userSites;
  const { usedFullText, fullTextTruncado, alfrescoMatches, ...textoCompleto } =
    enAlfresco
      ? await buscarTextoCompleto(
          deps,
          texto,
          alcance.isAdmin && !query.sitio,
          sitios,
          normalizarExtensiones(query.extension),
        )
      : SIN_ALFRESCO;
  // Sin la lista de sitios no hay dónde buscar: tampoco se miró el contenido.
  const sinSitios =
    alcance.sitiosFallo ||
    (alcance.isAdmin && Boolean(query.sitio) && sitios.length === 0);
  const fullTextFallo =
    textoCompleto.fullTextFallo || (enAlfresco && sinSitios);

  // Misma regla de visibilidad para ambas fuentes. Sin esto, un documento
  // reservado se listaría como "archivo sin ficha" al no salir en el SQL.
  const ocultos = await deps.accessService.getNodosOcultos(
    alfrescoMatches.map((m) => m.id),
    user,
  );
  const coincidencias = alfrescoMatches.filter((m) => !ocultos.has(m.id));

  const terminos = query.palabraClave?.trim()
    ? ((await deps.expandirPalabraClave?.(query.palabraClave)) ?? [])
    : [];
  const vigentes = query.soloVigentes
    ? ((await deps.estadosService?.codigosVigentes()) ?? [])
    : [];
  const campos =
    limpiarMetadatos(query.metadatos).length || texto
      ? ((await deps.camposService?.list(false, 'DOCUMENTO')) ?? [])
      : [];
  const columnas = campos.length
    ? deps.documentoRepo.metadata.columns.map((c) => c.propertyName)
    : [];

  /** Fichas visibles que cumplen los filtros, sin aplicar aún el texto. */
  const construir = (
    filtros: BuscarDocumentosQueryDto = query,
  ): SelectQueryBuilder<Documento> => {
    const qb = deps.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente');
    aplicarAlcance(qb, alcance);
    aplicarFiltros(qb, filtros, vigentes);
    aplicarPalabrasClave(qb, terminos);
    const metadatos = limpiarMetadatos(filtros.metadatos);
    if (metadatos.length) aplicarMetadatos(qb, metadatos, campos, columnas);
    if (filtros.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: filtros.expedienteId,
      });
    }
    return qb;
  };

  return {
    texto,
    restringidos: alcance.restringidos,
    usedFullText: Boolean(texto) && usedFullText,
    fullTextFallo,
    fullTextTruncado,
    coincidencias,
    campos,
    columnas,
    construir,
  };
}
