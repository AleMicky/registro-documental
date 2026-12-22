import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AuditoriaService } from '../../auditoria';
import type { CatEspecialidad } from '../entities/cat-especialidad.entity';
import { EspecialidadesService } from './especialidades.service';

describe('EspecialidadesService', () => {
  const actor = { sub: 'sub-1', username: 'admin.corani' };

  function setup() {
    const repo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((data: Partial<CatEspecialidad>) => ({ id: 'uuid-1', ...data })),
      save: vi.fn(async (entity: CatEspecialidad) => entity),
      remove: vi.fn(async () => undefined),
    };
    const auditoria = { registrar: vi.fn() };
    const service = new EspecialidadesService(
      repo as unknown as Repository<CatEspecialidad>,
      auditoria as unknown as AuditoriaService,
    );
    return { service, repo, auditoria };
  }

  it('crea especialidad normalizando código y poblando AuditableEntity', async () => {
    const { service, repo, auditoria } = setup();
    repo.findOne.mockResolvedValue(null);

    const created = await service.create(
      { codigo: ' civ ', nombre: 'Ingeniería Civil', orden: 2 },
      actor,
    );

    expect(created.codigo).toBe('CIV');
    expect(created.creadoPor).toBe('admin.corani');
    expect(created.actualizadoPor).toBe('admin.corani');
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'CATALOGO_ESPECIALIDAD_CREADA' }),
    );
  });

  it('lanza ConflictException si ya existe', async () => {
    const { service, repo } = setup();
    repo.findOne.mockResolvedValue({ id: 'dup', codigo: 'CIV' });

    await expect(
      service.create({ codigo: 'CIV', nombre: 'Ingeniería Civil' }, actor),
    ).rejects.toThrow(ConflictException);
  });

  it('lanza NotFoundException al actualizar inexistente', async () => {
    const { service, repo } = setup();
    repo.findOne.mockResolvedValue(null);

    await expect(
      service.update('missing', { nombre: 'Nueva' }, actor),
    ).rejects.toThrow(NotFoundException);
  });
});
