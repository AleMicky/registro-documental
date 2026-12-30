import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import type { BuscarDocumentosQueryDto } from '../dto/buscar-documentos.dto';
import { Documento } from '../entities/documento.entity';
import type { ConteosBusqueda } from '../types/documentos.types';
import { prepararConsulta } from '../utils/busqueda-consulta';
import { aplicarTexto } from '../utils/busqueda-texto';
import { parseStringArrayInput } from '../utils/metadatos-transform.util';
import { DocumentosAccessService } from './documentos-access.service';

/** Tipos de control cuyo valor se elige de una lista. */
const TIPOS_CONTABLES = new Set([
  'SELECCION',
  'SELECT_CATALOGO',
  'SELECCION_MULTIPLE',
  'LISTA',
  'BOOLEANO',
]);
const TIPOS_MULTIPLES = new Set(['SELECCION_MULTIPLE', 'LISTA']);

interface Faceta {
  expresion: string;
  parametros?: Record<string, string>;
  multiple?: boolean;
  /** Valor con el que cuenta un documento sin el dato. */
  vacio?: string;
  sinSuFiltro: BuscarDocumentosQueryDto;
}

@Injectable()
export class DocumentosConteosService {
  private readonly logger = new Logger(DocumentosConteosService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    private readonly camposService: CamposDocumentoService,
  ) {}

  /**
   * Fichas por cada opción de los filtros. Cada filtro se cuenta sin aplicarse
   * a sí mismo: así se ve qué habría al cambiar de opción.
   */
  async contar(
    query: BuscarDocumentosQueryDto,
    user: AuthenticatedUser,
  ): Promise<ConteosBusqueda> {
    const [consulta, catalogo] = await Promise.all([
      prepararConsulta(
        {
          documentoRepo: this.documentoRepo,
          alfrescoService: this.alfrescoService,
          accessService: this.accessService,
          camposService: this.camposService,
          logger: this.logger,
        },
        query,
        user,
      ),
      this.camposService.list(true, 'DOCUMENTO'),
    ]);
    const columnas = this.documentoRepo.metadata.columns.map(
      (c) => c.propertyName,
    );

    const contar = async (faceta: Faceta) => {
      const qb = consulta.construir(faceta.sinSuFiltro);
      aplicarTexto(
        qb,
        consulta.texto,
        consulta.campos,
        consulta.columnas,
        consulta.coincidencias.map((c) => c.id),
      );
      const filas = await qb
        .select(faceta.expresion, 'valor')
        .addSelect('COUNT(*)', 'total')
        .setParameters(faceta.parametros ?? {})
        .groupBy('1')
        .getRawMany<{ valor: string | null; total: string }>();
      return sumar(filas, faceta);
    };

    const campos = catalogo.filter(
      (c) =>
        TIPOS_CONTABLES.has(c.tipoControl) &&
        (!c.esSistema || columnas.includes(c.clave)),
    );
    const [sitio, extension, ...porCampo] = await Promise.all([
      contar({
        expresion: `SUBSTRING( documento.alfrescoPath FROM '/Sites/([^/]+)/')`,
        sinSuFiltro: { ...query, sitio: undefined },
      }),
      contar({
        expresion: 'documento.formatoExtension',
        sinSuFiltro: { ...query, extension: undefined },
      }),
      ...campos.map((c) =>
        contar({
          expresion: c.esSistema
            ? `CAST(documento.${c.clave} AS text)`
            : 'documento.metadatosExtra ->> :facetaClave',
          parametros: c.esSistema ? undefined : { facetaClave: c.clave },
          multiple: TIPOS_MULTIPLES.has(c.tipoControl),
          vacio: c.tipoControl === 'BOOLEANO' ? 'false' : undefined,
          sinSuFiltro: {
            ...query,
            metadatos: { ...query.metadatos, [c.clave]: undefined },
          },
        }),
      ),
    ]);

    return {
      sitio,
      extension,
      metadatos: Object.fromEntries(
        campos.map((c, i) => [c.clave, porCampo[i]]),
      ),
    };
  }
}

/** Claves en mayúsculas: los filtros tampoco distinguen. */
function sumar(
  filas: { valor: string | null; total: string }[],
  { multiple, vacio }: Pick<Faceta, 'multiple' | 'vacio'>,
): Record<string, number> {
  const conteo: Record<string, number> = {};
  for (const { valor, total } of filas) {
    const texto = valor?.trim() || vacio;
    if (!texto) continue;
    const valores = multiple ? (parseStringArrayInput(texto) ?? []) : [texto];
    for (const v of new Set(valores.map((x) => x.toUpperCase()))) {
      conteo[v] = (conteo[v] ?? 0) + Number(total);
    }
  }
  return conteo;
}
