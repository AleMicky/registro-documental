import type { SelectQueryBuilder } from 'typeorm';
import type { Documento } from '../entities/documento.entity';
import type { SearchDocumentItem } from '../types/documentos.types';

export const ORDENES_BUSQUEDA = [
  'relevancia',
  'recientes',
  'antiguos',
  'titulo',
] as const;
export type OrdenBusqueda = (typeof ORDENES_BUSQUEDA)[number];

/** Sin texto no hay relevancia: lo último modificado va primero. */
export function aplicarOrden(
  qb: SelectQueryBuilder<Documento>,
  orden: OrdenBusqueda,
): void {
  if (orden === 'titulo') qb.orderBy('documento.titulo', 'ASC');
  else qb.orderBy('documento.updatedAt', orden === 'antiguos' ? 'ASC' : 'DESC');
  qb.addOrderBy('documento.id', 'ASC');
}

const titulo = (item: SearchDocumentItem) =>
  item.documento?.titulo ?? item.nombreArchivo;
const fecha = (item: SearchDocumentItem) =>
  item.modifiedAt ? new Date(item.modifiedAt).getTime() : 0;

export function compararResultados(
  orden: OrdenBusqueda,
): (a: SearchDocumentItem, b: SearchDocumentItem) => number {
  switch (orden) {
    case 'titulo':
      return (a, b) =>
        titulo(a).localeCompare(titulo(b), 'es', { sensitivity: 'base' });
    case 'recientes':
      return (a, b) => fecha(b) - fecha(a);
    case 'antiguos':
      return (a, b) => fecha(a) - fecha(b);
    default:
      return () => 0;
  }
}

/**
 * Une dos listas ya ordenadas sin reordenarlas: así las páginas no repiten ni
 * saltan filas aunque PostgreSQL compare los títulos de otra forma.
 */
export function intercalar<T>(
  a: T[],
  b: T[],
  comparar: (x: T, y: T) => number,
): T[] {
  const unidas: T[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    unidas.push(comparar(a[i], b[j]) <= 0 ? a[i++] : b[j++]);
  }
  return [...unidas, ...a.slice(i), ...b.slice(j)];
}
