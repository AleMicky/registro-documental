import type { DataSource, EntityManager } from 'typeorm';

type Consulta = Pick<DataSource | EntityManager, 'query'>;

export interface NumeracionSitio {
  siteId: string;
  esquemaId: string;
  clave: string;
  /** Código base que resultaría con un número dado. */
  codigoCon: (numero: number) => string;
}

const MARCA = 987654321;

/** Mayor número que ese sitio ya usó con este mismo código. */
async function mayorDelSitio(
  db: Consulta,
  { siteId, codigoCon }: NumeracionSitio,
): Promise<number> {
  const [antes, despues = ''] = codigoCon(MARCA).split(String(MARCA));
  const filas: Array<{ codigo_base: string }> = await db.query(
    `SELECT codigo_base FROM documentos
     WHERE strpos(lower(alfresco_path), lower($1)) > 0
       AND starts_with(codigo_base, $2)`,
    [`/Sites/${siteId}/`, antes],
  );
  return (filas ?? []).reduce((mayor, { codigo_base }) => {
    if (!codigo_base.endsWith(despues)) return mayor;
    const medio = codigo_base.slice(
      antes.length,
      codigo_base.length - despues.length,
    );
    return /^\d+$/.test(medio) ? Math.max(mayor, Number(medio)) : mayor;
  }, 0);
}

/**
 * Siguiente número del sitio: tras su contador y sus documentos. Solo salta
 * uno si el código exacto ya existe, porque no puede repetirse.
 */
export async function siguienteDelSitio(
  db: Consulta,
  numeracion: NumeracionSitio,
  ultimo: number,
): Promise<number> {
  let numero = Math.max(ultimo, await mayorDelSitio(db, numeracion)) + 1;
  for (;;) {
    const usado: unknown[] = await db.query(
      'SELECT 1 FROM documentos WHERE codigo_base = $1 LIMIT 1',
      [numeracion.codigoCon(numero)],
    );
    if (!usado?.length) return numero;
    numero += 1;
  }
}
