import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AuditoriaService } from '../../auditoria';
import {
  type CatPalabraClave,
  PalabraClaveEstado,
} from '../entities/cat-palabra-clave.entity';
import { PalabrasClaveService } from './palabras-clave.service';

describe('PalabrasClaveService', () => {
  const actor = { sub: 'sub-1', username: 'admin.corani' };

  function setup() {
    const repo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((data: Partial<CatPalabraClave>) => ({ id: 'uuid-1', ...data })),
      save: vi.fn(async (entity: CatPalabraClave) => entity),
      remove: vi.fn(async () => undefined),
    };
    const auditoria = { registrar: vi.fn() };
    const service = new PalabrasClaveService(
      repo as unknown as Repository<CatPalabraClave>,
      auditoria as unknown as AuditoriaService,
    );
    return { service, repo, auditoria };
  }

  it('crea y aprueba palabra clave limpiando sinónimos', async () => {
    const { service, repo } = setup();
    repo.findOne.mockResolvedValueOnce(null);

    const created = await service.create(
      {
        codigo: 'kw-099',
        nombreNormalizado: 'Vertedero',
        categoria: 'Componentes técnicos',
        sinonimos: [' aliviadero ', '', 'desagüe'],
        estado: PalabraClaveEstado.PENDIENTE,
      },
      actor,
    );

    expect(created.codigo).toBe('KW-099');
    expect(created.sinonimos).toEqual(['aliviadero', 'desagüe']);
    expect(created.creadoPor).toBe('admin.corani');

    repo.findOne.mockResolvedValueOnce(created);
    const approved = await service.aprobar('uuid-1', actor);
    expect(approved.estado).toBe(PalabraClaveEstado.ACTIVO);
    expect(approved.activo).toBe(true);
  });
});
