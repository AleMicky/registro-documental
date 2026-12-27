import type { DataSource } from 'typeorm';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';

/** Evita que un nombre largo desborde la columna del código (80). */
const MAX_NOMBRE = 30;

const CATALOGOS: Record<string, string> = {
  'tipos-documentales': 'cat_tipos_documentales',
  'niveles-confidencialidad': 'cat_niveles_confidencialidad',
  'estados-documentales': 'cat_estados_documentales',
};

async function buscarNombre(
  dataSource: DataSource,
  clave: string,
  codigo: string,
  siteId?: string,
): Promise<string | undefined> {
  const opciones = await dataSource.query<Array<{ nombre: string }>>(
    `SELECT o.valor AS nombre
     FROM cat_campo_opciones o
     JOIN cat_campos_documento c ON c.id = o.campo_id
     WHERE c.clave = $1 AND o.codigo = $2
       AND (o.site_id IS NULL OR o.site_id = $3)
     ORDER BY o.site_id NULLS LAST
     LIMIT 1`,
    [clave, codigo, siteId ?? null],
  );
  if (opciones[0]) return opciones[0].nombre;

  const campos = await dataSource.query<Array<{ catalogo_fuente: string }>>(
    'SELECT catalogo_fuente FROM cat_campos_documento WHERE clave = $1',
    [clave],
  );
  const tabla = CATALOGOS[campos[0]?.catalogo_fuente];
  if (!tabla) return undefined;
  const filas = await dataSource.query<Array<{ nombre: string }>>(
    `SELECT nombre FROM ${tabla} WHERE codigo = $1 LIMIT 1`,
    [codigo],
  );
  return filas[0]?.nombre;
}

/**
 * Valores con los que se escribe el código: en los segmentos marcados con
 * `usarNombre` cambia el código de la opción por su nombre.
 */
export async function valoresParaCodigo(
  esquema: CatEsquemaCodificacion,
  valores: Record<string, unknown>,
  dataSource?: DataSource,
  siteId?: string,
): Promise<Record<string, unknown>> {
  const resultado = { ...valores };
  if (!dataSource) return resultado;

  for (const { usarNombre, campoClave } of esquema.segmentos) {
    if (!usarNombre || !campoClave) continue;
    const codigo = valores[campoClave];
    if (typeof codigo !== 'string' || !codigo.trim()) continue;
    const nombre = await buscarNombre(
      dataSource,
      campoClave,
      codigo.trim(),
      siteId,
    );
    if (nombre) resultado[campoClave] = nombre.slice(0, MAX_NOMBRE).trim();
  }
  return resultado;
}
