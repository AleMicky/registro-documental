import { describe, expect, it } from 'vitest';
import { generaCiclo } from './campo-opciones.ciclos';

const opciones = [
  { id: 'a1', campoId: 'A' },
  { id: 'b1', campoId: 'B' },
  { id: 'c1', campoId: 'C' },
];
// B depende de A, C depende de B.
const condiciones = [
  { opcionId: 'b1', opcionPadreId: 'a1' },
  { opcionId: 'c1', opcionPadreId: 'b1' },
];

describe('generaCiclo', () => {
  it('detecta una dependencia circular indirecta', () => {
    expect(generaCiclo('A', ['C'], opciones, condiciones)).toBe(true);
  });

  it('permite dependencias sin ciclo', () => {
    expect(generaCiclo('C', ['A'], opciones, condiciones)).toBe(false);
  });
});
