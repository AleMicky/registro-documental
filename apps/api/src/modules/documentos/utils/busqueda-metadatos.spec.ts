import type { SelectQueryBuilder } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { Documento } from '../entities/documento.entity';
import {
  aplicarFiltros,
  aplicarPalabrasClave,
  normalizarExtension,
  tieneFiltrosDeMetadatos,
} from './busqueda-filtros';
import { aplicarMetadatos, limpiarMetadatos } from './busqueda-metadatos';
import { aplicarTexto } from './busqueda-texto';

function crearQb() {
  const andWhere = vi.fn();
  return {
    andWhere,
    qb: { andWhere } as unknown as SelectQueryBuilder<Documento>,
  };
}

const campos = [
  { clave: 'codigoOrigen', tipoControl: 'TEXTO', esSistema: true },
  { clave: 'fantasma', tipoControl: 'TEXTO', esSistema: true },
  { clave: 'prioridad', tipoControl: 'SELECCION', esSistema: false },
];

describe('filtros por metadatos', () => {
  it('usa la columna en campos de sistema y metadatosExtra en los demás', () => {
    const { qb, andWhere } = crearQb();
    aplicarMetadatos(
      qb,
      [
        ['codigoOrigen', 'A_1'],
        ['prioridad', 'ALTA'],
      ],
      campos,
      ['codigoOrigen'],
    );

    expect(andWhere).toHaveBeenNthCalledWith(
      1,
      'CAST(documento.codigoOrigen AS text) ILIKE :metaValor0',
      { metaValor0: '%A\\_1%' },
    );
    expect(andWhere).toHaveBeenNthCalledWith(
      2,
      'UPPER(( documento.metadatosExtra ->> :metaClave1 )) = UPPER(:metaValor1)',
      { metaClave1: 'prioridad', metaValor1: 'ALTA' },
    );
  });

  it('rechaza claves fuera del catálogo o sin columna', () => {
    const { qb } = crearQb();
    for (const clave of ['noExiste', 'fantasma']) {
      expect(() =>
        aplicarMetadatos(qb, [[clave, 'x']], campos, ['codigoOrigen']),
      ).toThrow(clave);
    }
  });

  it('ignora valores vacíos y cuenta los demás como filtro de ficha', () => {
    expect(limpiarMetadatos({ a: ' ', b: null, c: ' x ' })).toEqual([
      ['c', 'x'],
    ]);
    expect(tieneFiltrosDeMetadatos({ metadatos: { a: '' } })).toBe(false);
    expect(tieneFiltrosDeMetadatos({ metadatos: { a: '1' } })).toBe(true);
  });

  it('filtra la extensión por el nombre del archivo, con o sin punto', () => {
    expect(normalizarExtension('.PDF')).toBe('.pdf');
    const { qb, andWhere } = crearQb();
    aplicarFiltros(qb, { extension: 'PDF' });
    expect(andWhere).toHaveBeenCalledWith(
      'documento.nombreArchivo ILIKE :extension',
      { extension: '%.pdf' },
    );
  });

  it('no usa "::" tras una propiedad: TypeORM no la traduciría', () => {
    const { qb, andWhere } = crearQb();
    aplicarPalabrasClave(qb, ['presa']);
    aplicarTexto(
      qb,
      'presa',
      [{ clave: 'palabrasClave', tipoControl: 'LISTA', esSistema: true }],
      ['palabrasClave'],
    );
    for (const [sql] of andWhere.mock.calls) {
      expect(sql).not.toMatch(/documento\.\w+::/);
    }
  });

  it('el texto libre busca solo en los metadatos que define el catálogo', () => {
    const { qb, andWhere } = crearQb();
    aplicarTexto(qb, 'x', campos, ['codigoOrigen', 'responsable']);
    const [sql] = andWhere.mock.calls[0];
    expect(sql).toContain('documento.codigoOrigen');
    expect(sql).not.toContain('responsable');
    expect(sql).not.toContain('fantasma');
  });

  it('acepta rangos de fecha abiertos y fechas exactas', () => {
    const fecha = [{ clave: 'f', tipoControl: 'FECHA', esSistema: false }];
    const casos = {
      '2026-01-01..': '2026-01-01..9999-12-31',
      '..2026-02-01': '0000-01-01..2026-02-01',
      '2026-01-01': '2026-01-01..2026-01-01',
    };
    for (const [valor, esperado] of Object.entries(casos)) {
      const { qb, andWhere } = crearQb();
      aplicarMetadatos(qb, [['f', valor]], fecha, []);
      expect(andWhere.mock.calls[0][1].metaValor0).toBe(esperado);
    }
  });
});
