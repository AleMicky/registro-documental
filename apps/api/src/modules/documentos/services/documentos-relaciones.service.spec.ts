import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DocumentosRelacionesService } from './documentos-relaciones.service';

const user = { username: 'ana', roles: [] } as never;
const doc = (id: string) => ({
  id,
  alfrescoNodeId: `nodo-${id}`,
  titulo: id,
  codigo: null,
  revision: 'RV00',
  estado: 'ACTIVO',
});
const tipo = {
  id: 't',
  codigo: 'REEMPLAZA',
  nombre: 'Reemplaza a',
  nombreInverso: 'Reemplazado por',
};
const relacion = (origenId: string, destinoId: string) => ({
  id: `${origenId}-${destinoId}`,
  origenId,
  destinoId,
  tipo,
});

function setup() {
  const relacionRepo = {
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(1),
    create: vi.fn((v: object) => v),
    save: vi.fn((v: object) => Promise.resolve({ id: 'r', ...v })),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const tipoRepo = { findOne: vi.fn().mockResolvedValue(tipo) };
  const access = {
    findOne: vi.fn((id: string) => Promise.resolve(doc(id))),
    assertPuedeEditar: vi.fn(),
  };
  const alfresco = {
    getNode: vi.fn().mockResolvedValue({ aspectNames: ['cm:titled'] }),
    updateNode: vi.fn(),
  };
  const asociaciones = { crear: vi.fn(), eliminar: vi.fn() };
  const service = new DocumentosRelacionesService(
    relacionRepo as never,
    tipoRepo as never,
    access as never,
    alfresco as never,
    asociaciones as never,
  );
  return { service, relacionRepo, access, alfresco, asociaciones };
}

describe('DocumentosRelacionesService', () => {
  const dto = { destinoId: 'b', tipoId: 't' };

  it('rechaza relacionar un documento consigo mismo', async () => {
    const { service } = setup();
    await expect(
      service.create('a', { destinoId: 'a', tipoId: 't' }, user),
    ).rejects.toThrow(BadRequestException);
  });

  it('crea la relación, añade el aspecto y asocia en Alfresco', async () => {
    const { service, alfresco, asociaciones } = setup();
    const item = await service.create('a', dto, user);

    expect(alfresco.updateNode).toHaveBeenCalledWith('nodo-a', {
      aspectNames: ['cm:titled', 'ende:fichaDocumental'],
    });
    expect(asociaciones.crear).toHaveBeenCalledWith(
      'nodo-a',
      'nodo-b',
      'ende:documentoRelacionado',
    );
    expect(item.syncPendiente).toBe(false);
  });

  it('conserva la relación como pendiente si Alfresco falla', async () => {
    const { service, relacionRepo, asociaciones } = setup();
    asociaciones.crear.mockRejectedValue(new ServiceUnavailableException());

    const item = await service.create('a', dto, user);

    expect(relacionRepo.save).toHaveBeenCalled();
    expect(item.syncPendiente).toBe(true);
  });

  it('oculta documentos sin acceso y usa el nombre inverso', async () => {
    const { service, relacionRepo, access } = setup();
    relacionRepo.find.mockResolvedValue([
      relacion('b', 'a'),
      relacion('a', 'secreto'),
    ]);
    access.findOne.mockImplementation((id: string) =>
      id === 'secreto'
        ? Promise.reject(new ForbiddenException())
        : Promise.resolve(doc(id)),
    );

    const items = await service.list('a', user);

    expect(items).toHaveLength(1);
    expect(items[0].etiqueta).toBe('Reemplazado por');
  });

  it('no borra la fila si Alfresco no puede quitar la asociación', async () => {
    const { service, relacionRepo, asociaciones } = setup();
    relacionRepo.findOne.mockResolvedValue(relacion('a', 'b'));
    asociaciones.eliminar.mockRejectedValue(new ServiceUnavailableException());

    await expect(service.remove('a', 'a-b', user)).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(relacionRepo.delete).not.toHaveBeenCalled();
  });

  it('mantiene la asociación si queda otra relación del mismo par', async () => {
    const { service, relacionRepo, asociaciones } = setup();
    relacionRepo.findOne.mockResolvedValue(relacion('a', 'b'));
    relacionRepo.count.mockResolvedValue(2);

    await service.remove('a', 'a-b', user);

    expect(asociaciones.eliminar).not.toHaveBeenCalled();
    expect(relacionRepo.delete).toHaveBeenCalledWith('a-b');
  });
});
