import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { CatEstadoDocumental } from '../entities/cat-estado-documental.entity';
import { EstadosDocumentalesService } from './estados-documentales.service';

const estado = (codigo: string, flags: Partial<CatEstadoDocumental> = {}) => ({
  codigo,
  esInicial: false,
  esVigente: false,
  bloqueaEdicion: false,
  ...flags,
});

const crear = (estados: unknown[]) =>
  new EstadosDocumentalesService({
    find: vi.fn().mockResolvedValue(estados),
  } as unknown as Repository<CatEstadoDocumental>);

describe('EstadosDocumentalesService.resolverEstadoNuevo', () => {
  const catalogo = [
    estado('BORRADOR', { esInicial: true }),
    estado('EN_REVISION'),
    estado('APROBADO', { bloqueaEdicion: true }),
    estado('VIGENTE', { esVigente: true, bloqueaEdicion: true }),
  ];

  it('usa el estado marcado como inicial', async () => {
    await expect(crear(catalogo).resolverEstadoNuevo()).resolves.toBe(
      'BORRADOR',
    );
  });

  it('respeta el estado de la carpeta si no equivale a una aprobación', async () => {
    await expect(
      crear(catalogo).resolverEstadoNuevo('EN_REVISION'),
    ).resolves.toBe('EN_REVISION');
  });

  it.each(['APROBADO', 'VIGENTE', 'ACTIVO'])(
    'ignora %s como estado de entrada',
    async (preferido) => {
      await expect(
        crear(catalogo).resolverEstadoNuevo(preferido),
      ).resolves.toBe('BORRADOR');
    },
  );

  it('falla si el catálogo no tiene estado inicial', async () => {
    await expect(
      crear([estado('VIGENTE')]).resolverEstadoNuevo(),
    ).rejects.toThrow('estado documental inicial');
  });
});

describe('EstadosDocumentalesService: estados de retiro', () => {
  it.each([{ esVigente: true }, { esInicial: true }])(
    'no admite un retiro que además sea %o',
    async (flags) => {
      const service = new EstadosDocumentalesService({
        findOne: vi.fn().mockResolvedValue(null),
      } as unknown as Repository<CatEstadoDocumental>);

      await expect(
        service.create(
          { codigo: 'X', nombre: 'X', esRetirado: true, ...flags },
          { sub: 'u', username: 'u' },
        ),
      ).rejects.toThrow('Un estado de retiro');
    },
  );
});
