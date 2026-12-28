import type {
  CatEsquemaCodificacion,
  SegmentoCodificacion,
} from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { prefijoInicial } from '../../catalogos/utils/prefijo-inicial';
import { normalizeCodeToken } from './codificacion-segmentos';

export interface EsquemaDeSitio {
  esquema: CatEsquemaCodificacion;
  /** Parte fija de la clave del contador; sin ella numera el formato entero. */
  claveSitio?: string;
}

/**
 * Cada sitio numera lo suyo. Un formato propio con prefijo único ya lo hace;
 * si el prefijo lo comparten otros, el código lleva además el sitio (no puede
 * repetirse) y el contador empieza aparte.
 */
export function separarPorSitio(
  esquema: CatEsquemaCodificacion,
  formatos: CatEsquemaCodificacion[],
  siteId?: string,
): EsquemaDeSitio {
  const sigla = normalizeCodeToken(siteId);
  if (!siteId || !sigla) return { esquema };

  const prefijo = prefijoInicial(esquema.segmentos);
  const propio =
    esquema.siteId === siteId &&
    prefijo &&
    !formatos.some(
      (f) =>
        f.id !== esquema.id &&
        f.siteId !== siteId &&
        prefijoInicial(f.segmentos) === prefijo,
    );
  const yaLoLleva = esquema.segmentos.some(
    (s) => s.tipo === 'PREFIJO_FIJO' && normalizeCodeToken(s.valorFijo) === sigla,
  );
  if (propio || yaLoLleva) return { esquema };

  const ordenados = [...esquema.segmentos].sort((a, b) => a.orden - b.orden);
  const posicion = ordenados[0]?.tipo === 'PREFIJO_FIJO' ? 1 : 0;
  const segmentoSitio: SegmentoCodificacion = {
    orden: 0,
    tipo: 'PREFIJO_FIJO',
    etiqueta: 'Sitio',
    valorFijo: sigla,
    usaEnCorrelativo: false,
    obligatorio: true,
  };
  ordenados.splice(posicion, 0, segmentoSitio);

  return {
    esquema: {
      ...esquema,
      segmentos: ordenados.map((s, i) => ({ ...s, orden: i + 1 })),
    },
    claveSitio: `SITE:${siteId.toUpperCase()}`,
  };
}
