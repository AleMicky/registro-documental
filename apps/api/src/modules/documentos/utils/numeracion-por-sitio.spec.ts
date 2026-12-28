import { describe, expect, it } from 'vitest';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { evaluateInputs } from './codificacion-segmentos';
import { separarPorSitio } from './numeracion-por-sitio';

const formato = (id: string, siteId: string | null, prefijo: string) =>
  ({
    id,
    siteId,
    segmentos: [
      { orden: 1, tipo: 'PREFIJO_FIJO', etiqueta: 'P', valorFijo: prefijo },
      { orden: 2, tipo: 'CORRELATIVO', etiqueta: 'C' },
    ],
  }) as CatEsquemaCodificacion;

describe('separarPorSitio', () => {
  const general = formato('g', null, 'EC');
  const clave = (siteId: string) => {
    const { esquema, claveSitio } = separarPorSitio(general, [general], siteId);
    return evaluateInputs(esquema, {}, undefined, claveSitio).claveCorrelativo;
  };

  it('numera aparte cada sitio que comparte formato', () => {
    expect(clave('gpp')).toBe('SITE:GPP');
    expect(clave('obras')).toBe('SITE:OBRAS');
    expect(
      separarPorSitio(general, [general], 'gpp').esquema.segmentos[1].valorFijo,
    ).toBe('GPP');
  });

  it('separa también la copia que conserva el prefijo general', () => {
    const copia = formato('c', 'gpp', 'EC');
    expect(separarPorSitio(copia, [general, copia], 'gpp').claveSitio).toBe(
      'SITE:GPP',
    );
  });

  it('respeta el formato propio con prefijo único y su numeración', () => {
    const propio = formato('p', 'gpp', 'OBRA');
    expect(separarPorSitio(propio, [general, propio], 'gpp')).toEqual({
      esquema: propio,
    });
  });
});
