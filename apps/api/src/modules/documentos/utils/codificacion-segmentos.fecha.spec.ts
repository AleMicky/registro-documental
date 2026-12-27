import { describe, expect, it } from 'vitest';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { buildResponse, evaluateInputs } from './codificacion-segmentos';

const esquema = {
  separador: '-',
  prefijoRevision: 'RV',
  digitosRevision: 2,
  segmentos: [
    {
      orden: 1,
      tipo: 'GESTION',
      etiqueta: 'Mes',
      formatoFecha: 'AAMM',
      usaEnCorrelativo: true,
      obligatorio: true,
    },
    {
      orden: 2,
      tipo: 'METADATO',
      etiqueta: 'Área',
      campoClave: 'area',
      usaEnCorrelativo: false,
      obligatorio: false,
    },
  ],
} as unknown as CatEsquemaCodificacion;

describe('segmentos de fecha y opcionales', () => {
  it('usa la fecha del documento y omite el opcional vacío', () => {
    const valores = { fechaDocumento: '2025-03-09' };
    const { claveCorrelativo, faltantes } = evaluateInputs(esquema, valores);

    expect(claveCorrelativo).toBe('2503');
    expect(faltantes).toEqual([]);
    expect(
      buildResponse(esquema, valores, '001', claveCorrelativo, faltantes)
        .codigoBase,
    ).toBe('2503');
  });
});
