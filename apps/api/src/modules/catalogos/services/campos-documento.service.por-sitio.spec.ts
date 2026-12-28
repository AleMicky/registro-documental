import { ConflictException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CamposDocumentoService } from './campos-documento.service';

function buildService(existentes: Partial<CatCampoDocumento>[]) {
  const repo = {
    findOne: vi.fn(({ where }: { where: { clave: string } }) =>
      Promise.resolve(existentes.find((c) => c.clave === where.clave) ?? null),
    ),
    maximum: vi.fn().mockResolvedValue(120),
    create: vi.fn((data: Partial<CatCampoDocumento>) => data),
    save: vi.fn((data: Partial<CatCampoDocumento>) => Promise.resolve(data)),
  };
  return new CamposDocumentoService(
    repo as unknown as Repository<CatCampoDocumento>,
  );
}

const dto = {
  clave: 'prioridad',
  etiqueta: 'Prioridad',
  alfrescoPropiedad: 'endedin:prioridad',
};
const user = { sub: 'u1', username: 'admin' };

describe('campos de metadatos por sitio', () => {
  it('un campo nuevo queda después de los existentes', async () => {
    const creado = await buildService([]).create(dto, user);

    expect(creado.orden).toBe(121);
  });

  it('permite el mismo nombre en otro sitio usando otra clave', async () => {
    const service = buildService([{ clave: 'prioridad', siteId: 'obras' }]);

    const creado = await service.create({ ...dto, siteId: 'legal' }, user);

    expect(creado).toMatchObject({
      siteId: 'legal',
      clave: 'prioridad2',
      alfrescoPropiedad: 'endedin:prioridad2',
    });
  });

  it('rechaza repetir un campo del mismo sitio o general', async () => {
    for (const siteId of ['legal', null]) {
      const service = buildService([{ clave: 'prioridad', siteId }]);

      await expect(
        service.create({ ...dto, siteId: 'legal' }, user),
      ).rejects.toBeInstanceOf(ConflictException);
    }
  });
});

describe('eliminar campos de metadatos', () => {
  const buildRemove = (esSistema: boolean) => {
    const repo = {
      findOne: vi.fn().mockResolvedValue({ id: 'c1', esSistema }),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const service = new CamposDocumentoService(
      repo as unknown as Repository<CatCampoDocumento>,
    );
    return { repo, service };
  };

  it('no permite eliminar un campo del sistema', async () => {
    const { repo, service } = buildRemove(true);

    await expect(service.remove('c1', user)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repo.delete).not.toHaveBeenCalled();
  });

  it('elimina un campo propio', async () => {
    const { repo, service } = buildRemove(false);

    await service.remove('c1', user);

    expect(repo.delete).toHaveBeenCalledWith({ id: 'c1' });
  });
});
