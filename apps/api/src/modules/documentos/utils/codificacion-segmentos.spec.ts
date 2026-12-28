import { describe, expect, it } from 'vitest';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { ajustarACamposDeCarpeta, evaluateInputs } from './codificacion-segmentos';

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

describe('ajustarACamposDeCarpeta', () => {
  const metadato = (orden: number, campoClave: string) => ({
    orden,
    tipo: 'METADATO' as const,
    etiqueta: campoClave,
    campoClave,
    obligatorio: true,
    usaEnCorrelativo: true,
  });
  const esquema = {
    segmentos: [metadato(1, 'tipoDocumental'), metadato(2, 'etapaCodigo')],
  } as CatEsquemaCodificacion;

  it('solo exige los campos que la carpeta tiene en sus metadatos', () => {
    const ajustado = ajustarACamposDeCarpeta(esquema, ['tipoDocumental']);
    expect(evaluateInputs(ajustado, {}).faltantes).toEqual(['tipoDocumental']);
  });

  it('sin metadatos configurados mantiene el esquema', () => {
    const ajustado = ajustarACamposDeCarpeta(esquema, []);
    expect(evaluateInputs(ajustado, {}).faltantes).toHaveLength(2);
  });
});
