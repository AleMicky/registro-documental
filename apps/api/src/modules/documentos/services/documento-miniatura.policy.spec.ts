import { describe, expect, it, vi } from 'vitest';
import { DocumentoNodeAccessPolicy } from './documento-node-access.policy';

type Deps = ConstructorParameters<typeof DocumentoNodeAccessPolicy>;

function crearPolitica(confidencialidad: string | null, parametro: string) {
  const repo = {
    findOne: vi
      .fn()
      .mockResolvedValue(confidencialidad ? { confidencialidad } : null),
  };
  const acceso = {
    getNivelesRestringidos: vi.fn().mockResolvedValue(['RESTRINGIDO']),
  };
  const parametros = { getValor: vi.fn().mockResolvedValue(parametro) };

  return new DocumentoNodeAccessPolicy(
    repo as unknown as Deps[0],
    {} as Deps[1],
    acceso as unknown as Deps[2],
    undefined,
    parametros as unknown as Deps[4],
  );
}

describe('DocumentoNodeAccessPolicy.allowsLargeThumbnail', () => {
  it.each([
    ['INTERNO', 'PUBLICO,INTERNO', true],
    ['CONFIDENCIAL', 'PUBLICO,INTERNO', false],
    ['RESTRINGIDO', 'PUBLICO,RESTRINGIDO', false],
    ['INTERNO', '', false],
    [null, 'PUBLICO,INTERNO', false],
  ])('nivel %s con parámetro "%s" → %s', async (nivel, parametro, esperado) => {
    await expect(
      crearPolitica(nivel, parametro).allowsLargeThumbnail('n1'),
    ).resolves.toBe(esperado);
  });
});
