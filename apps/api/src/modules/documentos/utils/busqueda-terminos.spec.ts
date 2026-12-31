import { describe, expect, it } from 'vitest';
import { separarTerminos } from './busqueda-terminos';

describe('separarTerminos', () => {
  it.each([
    ['informe de turbina', ['informe', 'turbina']],
    ['"golpe de ariete" presa', ['golpe de ariete', 'presa']],
    ['«acta de entrega», 2025', ['acta de entrega', '2025']],
    ['EC-INF-009-RV00', ['EC-INF-009-RV00']],
    ['Presa presa', ['presa']],
    ['"sin cerrar', ['sin', 'cerrar']],
    ['de la', ['de', 'la']],
    ['%', ['%']],
    ['  ', []],
  ])('%s', (texto, esperado) => {
    expect(separarTerminos(texto)).toEqual(esperado);
  });
});
