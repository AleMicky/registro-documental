import { ConflictException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CamposDocumentoService } from './campos-documento.service';

function buildService(existentes: Partial<CatCampoDocumento>[]) {
  const repo = {
    findOne: vi.fn(({ where }: { where: { clave: string } }) =>
      Promise.resolve(
        existentes.find((c) => c.clave === where.clave) ?? null,
      ),
    ),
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
