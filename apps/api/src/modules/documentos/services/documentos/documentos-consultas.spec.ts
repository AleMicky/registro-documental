import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it, vi } from 'vitest';
import { ListDocumentosQueryDto } from '../../dto/list-documentos.dto';
import { DocumentosConsultas } from './documentos-consultas';

async function ordenDe(query: Partial<ListDocumentosQueryDto>) {
  const orden: unknown[][] = [];
  const qb: Record<string, unknown> = {
    getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
  };
  for (const metodo of ['leftJoinAndSelect', 'skip', 'take', 'andWhere']) {
    qb[metodo] = vi.fn(() => qb);
  }
  for (const metodo of ['orderBy', 'addOrderBy']) {
    qb[metodo] = vi.fn((...args: unknown[]) => {
      orden.push(args);
      return qb;
    });
  }
  const consultas = Object.assign(
    Object.create(DocumentosConsultas.prototype) as DocumentosConsultas,
    { documentoRepo: { createQueryBuilder: () => qb } },
  );
  await consultas.findAll({ page: 1, limit: 20, ...query });
  return orden;
}

const errores = (query: object) =>
  validateSync(plainToInstance(ListDocumentosQueryDto, query)).map(
    (error) => error.property,
  );

describe('DocumentosConsultas: orden del listado', () => {
  it('por defecto muestra primero los más recientes', async () => {
    expect(await ordenDe({})).toEqual([
      ['documento.createdAt', 'DESC'],
      ['documento.id', 'ASC'],
    ]);
  });

  it('ordena por la columna pedida y desempata por fecha e id', async () => {
    expect(
      await ordenDe({ ordenarPor: 'titulo', direccion: 'desc' }),
    ).toEqual([
      ['documento.titulo', 'DESC', 'NULLS LAST'],
      ['documento.createdAt', 'DESC'],
      ['documento.id', 'ASC'],
    ]);
  });

  it('no repite la fecha cuando ya es la columna de orden', async () => {
    expect(await ordenDe({ ordenarPor: 'createdAt' })).toEqual([
      ['documento.createdAt', 'ASC', 'NULLS LAST'],
      ['documento.id', 'ASC'],
    ]);
  });

  it('rechaza columnas y direcciones no permitidas', () => {
    expect(errores({ ordenarPor: 'titulo', direccion: 'asc' })).toEqual([]);
    expect(errores({ ordenarPor: 'id; DROP', direccion: 'x' })).toEqual([
      'ordenarPor',
      'direccion',
    ]);
  });
});
