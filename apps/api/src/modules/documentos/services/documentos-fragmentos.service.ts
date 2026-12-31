import { Injectable, Logger } from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { FragmentosBusqueda, SegmentoTexto } from '../types/documentos.types';
import {
  aSegmentos,
  MARCA_FIN,
  MARCA_INICIO,
} from '../utils/busqueda-fragmentos';
import { clausulasDeTexto } from '../utils/busqueda-fulltext';
import { DocumentosAccessService } from './documentos-access.service';

const LARGO_FRAGMENTO = 160;
/** Cada comprobación de permisos hace varias consultas a Alfresco. */
const COMPROBACIONES_A_LA_VEZ = 5;

/** Trozos del contenido donde aparece lo buscado. */
@Injectable()
export class DocumentosFragmentosService {
  private readonly logger = new Logger(DocumentosFragmentosService.name);

  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
  ) {}

  async listar(
    q: string,
    nodos: string[],
    user: AuthenticatedUser,
  ): Promise<FragmentosBusqueda> {
    const clausulas = clausulasDeTexto(q);
    const ocultos = await this.accessService.getNodosOcultos(nodos, user);
    const visibles = [...new Set(nodos)].filter((id) => !ocultos.has(id));
    if (!clausulas.length || !visibles.length) return {};

    const ids = visibles.map((id) => `ID:'workspace://SpacesStore/${id}'`);
    const hallados = await this.alfrescoService
      .searchNodes({
        query: [...clausulas, `(${ids.join(' OR ')})`].join(' AND '),
        maxItems: visibles.length,
        highlight: {
          prefix: MARCA_INICIO,
          postfix: MARCA_FIN,
          // Varias palabras pueden estar en partes distintas del archivo.
          snippetCount: Math.min(clausulas.length, 2),
          fragmentSize: LARGO_FRAGMENTO,
          fields: [{ field: 'cm:content' }],
        },
      })
      .catch((error: unknown) => {
        // Es un complemento: sin él los resultados siguen siendo válidos.
        this.logger.warn(
          `No se pudieron obtener fragmentos: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
        return { items: [] };
      });

    const conTexto = hallados.items
      .map((nodo): [string, SegmentoTexto[]] => [
        nodo.id,
        aSegmentos(nodo.search?.highlight?.flatMap((h) => h.snippets) ?? []),
      ])
      .filter(([, segmentos]) => segmentos.length);
    return Object.fromEntries(await this.soloLegibles(conTexto, user));
  }

  /** El fragmento muestra contenido: exige lo mismo que la vista previa. */
  private async soloLegibles<T>(
    entradas: [string, T][],
    user: AuthenticatedUser,
  ): Promise<[string, T][]> {
    if (this.alfrescoService.isAppAdmin(user)) return entradas;
    const legibles: [string, T][] = [];
    for (let i = 0; i < entradas.length; i += COMPROBACIONES_A_LA_VEZ) {
      const grupo = entradas.slice(i, i + COMPROBACIONES_A_LA_VEZ);
      const permitidos = await Promise.all(
        grupo.map(([id]) =>
          this.alfrescoService.assertUserNodePermission(id, user, 'read').then(
            () => true,
            () => false,
          ),
        ),
      );
      legibles.push(...grupo.filter((_, k) => permitidos[k]));
    }
    return legibles;
  }
}
