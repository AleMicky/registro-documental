import type { SegmentoCodificacion } from '../entities/cat-esquema-codificacion.entity';

/** Primer texto fijo del formato: el prefijo con el que empieza el código. */
export function prefijoInicial(segmentos: SegmentoCodificacion[]): string | null {
  const fijo = [...segmentos]
    .sort((a, b) => a.orden - b.orden)
    .find((s) => s.tipo === 'PREFIJO_FIJO');
  return fijo?.valorFijo?.trim().toUpperCase() || null;
}
