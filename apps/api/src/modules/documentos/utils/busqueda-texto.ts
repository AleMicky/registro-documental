import type { SelectQueryBuilder } from 'typeorm';
import type { CatCampoDocumento } from '../../catalogos/entities/cat-campo-documento.entity';
import type { Documento } from '../entities/documento.entity';

/** Identidad del documento: existe aunque el catálogo no la configure. */
const COLUMNAS_BASE = ['codigo', 'titulo', 'nombreArchivo'];
/** Tipos cuyo valor guardado no es texto que alguien escribiría al buscar. */
const TIPOS_SIN_TEXTO = new Set(['FECHA', 'NUMERO', 'BOOLEANO']);

/** Patrón "contiene" donde `%` y `_` se buscan como texto normal. */
export function patronContiene(texto: string): string {
  return `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
}

/** Busca el texto en la identidad y en los metadatos del catálogo. */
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
  const clausulas = [
    ...COLUMNAS_BASE.map((c) => `documento.${c} ILIKE :term`),
    ...metadatos.map((c) => `CAST(documento.${c} AS text) ILIKE :term`),
    // Solo los valores: buscar "proyecto" no debe coincidir con la clave.
    'EXISTS (SELECT 1 FROM jsonb_each_text( documento.metadatosExtra ) extra WHERE extra.value ILIKE :term)',
  ];
  if (nodosCoincidentes.length) {
    clausulas.push('documento.alfrescoNodeId IN (:...nodosCoincidentes)');
  }
  qb.andWhere(`(${clausulas.join(' OR ')})`, {
    term: patronContiene(texto),
    ...(nodosCoincidentes.length ? { nodosCoincidentes } : {}),
  });
}
