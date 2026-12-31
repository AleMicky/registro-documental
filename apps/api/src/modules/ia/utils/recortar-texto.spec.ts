import { describe, expect, it } from 'vitest';
import { recortarTexto } from './recortar-texto';

describe('recortarTexto', () => {
  it('compacta espacios sin recortar si cabe', () => {
    expect(recortarTexto('  uno   dos \n\n\n tres ', 50)).toEqual({
      texto: 'uno dos\ntres',
      recortado: false,
    });
  });

  it('conserva el inicio y el final', () => {
    const { texto, recortado } = recortarTexto(
      `INICIO${'x'.repeat(500)}FIRMA`,
      40,
    );
    expect(recortado).toBe(true);
    expect(texto.startsWith('INICIO')).toBe(true);
    expect(texto.endsWith('FIRMA')).toBe(true);
    expect(texto.length).toBeLessThan(60);
  });
});
