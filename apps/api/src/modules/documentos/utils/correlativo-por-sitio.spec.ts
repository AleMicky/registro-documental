import { describe, expect, it, vi } from 'vitest';
import { siguienteDelSitio } from './correlativo-por-sitio';

const numeracion = {
  siteId: 'gpp',
  esquemaId: 'e1',
  clave: 'SITE:GPP',
  codigoCon: (n: number) => `EC-${String(n).padStart(3, '0')}`,
};

/** `propios`: documentos del sitio; `ajenos`: códigos usados en otros. */
const base = (propios: string[], ajenos: string[] = []) => ({
  query: vi.fn((sql: string, [valor]: string[]) =>
    Promise.resolve(
      sql.includes('strpos')
        ? propios.map((codigo_base) => ({ codigo_base }))
        : [...propios, ...ajenos].includes(valor)
          ? [1]
          : [],
    ),
  ),
});

describe('siguienteDelSitio', () => {
  it('empieza en 1 aunque otro sitio lleve números más altos', async () => {
    expect(await siguienteDelSitio(base([], ['EC-011']), numeracion, 0)).toBe(1);
  });

  it('sigue tras lo último del propio sitio', async () => {
    const db = base(['EC-004', 'EC-007']);
    expect(await siguienteDelSitio(db, numeracion, 0)).toBe(8);
    expect(await siguienteDelSitio(db, numeracion, 9)).toBe(10);
  });

  it('salta un código que ya existe, porque no puede repetirse', async () => {
    const db = base([], ['EC-001', 'EC-002']);
    expect(await siguienteDelSitio(db, numeracion, 0)).toBe(3);
  });
});
