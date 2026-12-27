import { describe, expect, it } from 'vitest';
import { codigoConRevision, siguienteRevision } from './revision-siguiente';

describe('revisión con el formato del sitio', () => {
  it('usa el prefijo y los dígitos del sitio aunque hayan cambiado', () => {
    expect(siguienteRevision('RV01', { prefijo: 'REV', digitos: 3 })).toBe(
      'REV002',
    );
    expect(siguienteRevision('X', { prefijo: 'RV', digitos: 2 })).toBeNull();
  });

  it('respeta la posición de la revisión en el código', () => {
    expect(codigoConRevision('EC/RV00/001', 'RV00', 'RV01')).toBe(
      'EC/RV01/001',
    );
    expect(codigoConRevision('EC-001', 'RV00', 'RV01')).toBe('EC-001');
  });
});
