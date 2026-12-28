import { describe, expect, it } from 'vitest';
import { propiedadTrasCambio, tipoControlCompatible } from './tipo-control-compatible';

describe('tipoControlCompatible', () => {
  it('permite cambiar entre tipos que se guardan igual', () => {
    expect(tipoControlCompatible('SELECCION', 'TEXTO')).toBe(true);
    expect(tipoControlCompatible('LISTA', 'SELECCION_MULTIPLE')).toBe(true);
    expect(tipoControlCompatible('FECHA', 'FECHA')).toBe(true);
    expect(tipoControlCompatible('SELECCION', 'SELECCION_MULTIPLE')).toBe(true);
    expect(tipoControlCompatible('SELECCION_MULTIPLE', 'SELECCION')).toBe(true);
  });

  it('rechaza los que cambian el dato en Alfresco', () => {
    expect(tipoControlCompatible('TEXTO', 'FECHA')).toBe(false);
    expect(tipoControlCompatible('NUMERO', 'BOOLEANO')).toBe(false);
  });
});

describe('propiedadTrasCambio', () => {
  it('pide una propiedad nueva solo al pasar a múltiple', () => {
    const cambio = (a: string, b: string) => propiedadTrasCambio('p:x', a, b);
    expect(cambio('SELECCION', 'SELECCION_MULTIPLE')).toBe('p:xMulti');
    expect(cambio('SELECCION_MULTIPLE', 'SELECCION')).toBe('p:x');
    expect(
      propiedadTrasCambio('p:xMulti', 'SELECCION', 'SELECCION_MULTIPLE'),
    ).toBe('p:xMulti');
  });
});
