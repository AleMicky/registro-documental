import { describe, expect, it } from 'vitest';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { evaluateInputs } from './codificacion-segmentos';

const esquema = (usaEnCorrelativo: boolean) =>
  ({
    segmentos: [
      { orden: 1, tipo: 'GESTION', etiqueta: 'Gestión', usaEnCorrelativo },
    ],
  }) as CatEsquemaCodificacion;

describe('segmento GESTION', () => {
  it('numera aparte por gestión cuando se marca', () => {
    expect(evaluateInputs(esquema(true), { gestion: 2025 }).claveCorrelativo)
      .toBe('2025');
    expect(evaluateInputs(esquema(true), {}).claveCorrelativo).toBe(
      String(new Date().getFullYear()),
    );
  });

  it('no parte la numeración si no se marca', () => {
    expect(evaluateInputs(esquema(false), {}).claveCorrelativo).toBe('GLOBAL');
  });
});
