import { describe, expect, it } from 'vitest';
import { Documento } from './documento.entity';

describe('Documento.actualizarFormato', () => {
  it.each([
    ['plano.final.dwg', 'DWG'],
    ['sin-extension', null],
  ])('la extensión de %s es %s', (nombreArchivo, esperado) => {
    const documento = Object.assign(new Documento(), {
      nombreArchivo,
      formatoExtension: 'PDF',
    });
    documento.actualizarFormato();
    expect(documento.formatoExtension).toBe(esperado);
  });
});
