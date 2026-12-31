import type { SelectQueryBuilder } from 'typeorm';
import type { CatCampoDocumento } from '../../catalogos/entities/cat-campo-documento.entity';
import type { Documento } from '../entities/documento.entity';
import { separarTerminos } from './busqueda-terminos';

/** Identidad del documento: existe aunque el catálogo no la configure. */
const COLUMNAS_BASE = ['codigo', 'titulo', 'nombreArchivo'];
/** Tipos cuyo valor guardado no es texto que alguien escribiría al buscar. */
const TIPOS_SIN_TEXTO = new Set(['FECHA', 'NUMERO', 'BOOLEANO']);

/** Patrón "contiene" donde `%` y `_` se buscan como texto normal. */
export function patronContiene(texto: string): string {
  return `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
}

/**
 * Busca en la identidad y en los metadatos del catálogo. Cada término puede
 * estar en un campo distinto, pero deben aparecer todos.
 */
export function aplicarTexto(
  qb: SelectQueryBuilder<Documento>,
  texto: string,
  campos: Pick<CatCampoDocumento, 'clave' | 'tipoControl' | 'esSistema'>[],
  columnas: string[],
  /** Fichas que ya coinciden por el contenido del archivo. */
  nodosCoincidentes: string[] = [],
): void {
  if (!texto) return;
  const metadatos = campos
    .filter(
      (c) =>
        c.esSistema &&
        columnas.includes(c.clave) &&
        !COLUMNAS_BASE.includes(c.clave) &&
        !TIPOS_SIN_TEXTO.has(c.tipoControl),
    )
    .map((c) => c.clave);
  const terminos = separarTerminos(texto);
  const contiene = (termino: string) => [
    ...COLUMNAS_BASE.map((c) => `documento.${c} ILIKE :${termino}`),
    ...metadatos.map((c) => `CAST(documento.${c} AS text) ILIKE :${termino}`),
    // Solo los valores: buscar "proyecto" no debe coincidir con la clave.
    `EXISTS (SELECT 1 FROM jsonb_each_text( documento.metadatosExtra ) extra WHERE extra.value ILIKE :${termino})`,
  ];
  const clausulas = [
    terminos.map((_, i) => `(${contiene(`term${i}`).join(' OR ')})`).join(' AND '),
  ];
  if (nodosCoincidentes.length) {
    clausulas.push('documento.alfrescoNodeId IN (:...nodosCoincidentes)');
  }
  qb.andWhere(`(${clausulas.join(' OR ')})`, {
    ...Object.fromEntries(
      terminos.map((t, i) => [`term${i}`, patronContiene(t)]),
    ),
    ...(nodosCoincidentes.length ? { nodosCoincidentes } : {}),
  });
}
