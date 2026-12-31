import { describe, expect, it } from 'vitest';
import type { CampoSugerible, OpcionCampo } from '../types';
import { validarSugerencia } from './validar-sugerencia';

const campo = (
  clave: string,
  tipoControl: string,
  opciones?: OpcionCampo[],
): CampoSugerible => ({
  clave,
  tipoControl,
  etiqueta: clave,
  descripcion: null,
  ...(opciones && { opciones }),
});
const opcion = (codigo: string, padres: OpcionCampo['padres'] = []) => ({
  codigo,
  nombre: codigo,
  padres,
});
const validar = (c: CampoSugerible, valor: unknown, texto = '') =>
  validarSugerencia([c], { [c.clave]: valor }, texto)[c.clave];

describe('validarSugerencia', () => {
  it('solo acepta códigos que existen en el catálogo', () => {
    const tipo = campo('tipoDocumental', 'SELECT_CATALOGO', [opcion('INF')]);
    expect(validar(tipo, 'INF')).toBe('INF');
    expect(validar(tipo, 'Informe')).toBeUndefined();
  });

  it('en selección múltiple exige que el documento mencione la opción', () => {
    const claves = campo('palabrasClave', 'SELECCION_MULTIPLE', [
      opcion('Turbina'),
      opcion('Presa'),
    ]);
    expect(
      validar(claves, ['Turbina', 'Presa'], 'Inspección de la turbina'),
    ).toEqual(['Turbina']);
  });

  it('descarta textos que no están en el documento, sin exigir tildes', () => {
    const elaboro = campo('elaboro', 'TEXTO');
    expect(validar(elaboro, 'Luis Peña', 'Revisado: LUIS PENA.')).toBe(
      'Luis Peña',
    );
    expect(validar(elaboro, 'Juan Pérez', 'Luis Peña')).toBeUndefined();
    expect(validar(elaboro, 'Ana', 'Mariana')).toBeUndefined();
  });

  it('el título y el resumen los redacta la IA', () => {
    expect(validar(campo('titulo', 'TEXTO'), 'Informe anual')).toBe(
      'Informe anual',
    );
    expect(validar(campo('descripcion', 'TEXTAREA'), 'Resumen')).toBe(
      'Resumen',
    );
  });

  it('exige una fecha real cuyo año aparezca en el documento', () => {
    const fecha = campo('fechaDocumento', 'FECHA');
    expect(validar(fecha, '2025-06-18', '18 de junio de 2025')).toBe(
      '2025-06-18',
    );
    expect(validar(fecha, '2025-06-18', 'Fecha: 18/06/25')).toBe('2025-06-18');
    expect(validar(fecha, '2025-02-30', '2025')).toBeUndefined();
    expect(validar(fecha, '2024-06-18', '2025')).toBeUndefined();
    expect(validar(fecha, '18/06/2025', '2025')).toBeUndefined();
  });

  it('en las listas quita lo inventado, lo vacío y lo repetido', () => {
    const reviso = campo('reviso', 'LISTA');
    expect(
      validar(reviso, ['Ana Rojas', 'Otro', ' ', 'Ana Rojas'], 'Ana Rojas'),
    ).toEqual(['Ana Rojas']);
    expect(validar(reviso, [], 'Ana Rojas')).toBeUndefined();
  });

  it('conserva false y 0, y descarta números que no aparecen', () => {
    expect(validar(campo('firmado', 'BOOLEANO'), false)).toBe(false);
    expect(validar(campo('monto', 'NUMERO'), 0, 'Total: 0')).toBe(0);
    expect(validar(campo('monto', 'NUMERO'), 1250.5, 'Bs 1.250,5')).toBe(
      1250.5,
    );
    expect(validar(campo('monto', 'NUMERO'), 99, 'Bs 1.250')).toBeUndefined();
  });

  it('quita en cadena las opciones cuya condición no se cumple', () => {
    const campos = [
      campo('nieto', 'SELECCION', [
        opcion('N', [{ campoClave: 'hijo', codigo: 'H' }]),
      ]),
      campo('hijo', 'SELECCION', [
        opcion('H', [{ campoClave: 'padre', codigo: 'P1' }]),
      ]),
      campo('padre', 'SELECCION', [opcion('P1'), opcion('P2')]),
    ];
    const respuesta = { nieto: 'N', hijo: 'H' };

    expect(
      validarSugerencia(campos, { ...respuesta, padre: 'P1' }, ''),
    ).toEqual({ nieto: 'N', hijo: 'H', padre: 'P1' });
    expect(
      validarSugerencia(campos, { ...respuesta, padre: 'P2' }, ''),
    ).toEqual({ padre: 'P2' });
  });
});
