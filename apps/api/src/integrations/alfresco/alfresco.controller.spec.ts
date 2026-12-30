import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../modules/auth';
import { AlfrescoController } from './alfresco.controller';
import type { AlfrescoService } from './alfresco.service';
import type { NodeAccessPolicyRegistry } from './node-access-policy.registry';

describe('AlfrescoController.searchNodes', () => {
  it('envía el alcance aparte para que la consulta no pueda escaparlo', async () => {
    const searchNodes = vi.fn().mockResolvedValue({ items: [] });
    const controller = new AlfrescoController(
      {
        isAppAdmin: () => false,
        listUserSites: () => Promise.resolve([{ documentLibraryId: 'lib-1' }]),
        searchNodes,
      } as unknown as AlfrescoService,
      {
        filterVisible: () => Promise.resolve([]),
      } as unknown as NodeAccessPolicyRegistry,
    );

    await controller.searchNodes({ query: 'x) OR (TEXT:y' }, {
      username: 'operador',
    } as AuthenticatedUser);

    expect(searchNodes).toHaveBeenCalledWith(
      expect.objectContaining({
        query: 'x) OR (TEXT:y',
        filterQueries: ["ANCESTOR:'workspace://SpacesStore/lib-1'"],
      }),
    );
  });
});

describe('AlfrescoController.updateNode', () => {
  const user = { username: 'operador' } as AuthenticatedUser;
  const crear = (isFolder = false) => {
    const updateNode = vi.fn();
    const controller = new AlfrescoController(
      {
        assertUserNodePermission: vi.fn(),
        getNode: () => Promise.resolve({ name: 'a.pdf', isFolder }),
        updateNode,
      } as unknown as AlfrescoService,
      {
        assert: vi.fn(),
        assertRenameAllowed: (_actual: string, nuevo: string) =>
          nuevo.endsWith('.pdf')
            ? Promise.resolve()
            : Promise.reject(new BadRequestException()),
      } as unknown as NodeAccessPolicyRegistry,
    );
    return { controller, updateNode };
  };

  it('no renombra a un formato no permitido, tampoco por propiedades', async () => {
    const { controller, updateNode } = crear();
    for (const dto of [
      { name: 'a.exe' },
      { properties: { 'cm:name': 'a.exe' } },
      { name: 'b.pdf', properties: { 'cm:name': 'a.exe' } },
    ]) {
      await expect(controller.updateNode('n1', dto, user)).rejects.toThrow(
        BadRequestException,
      );
    }
    expect(updateNode).not.toHaveBeenCalled();
  });

  it('permite un formato válido, editar sin renombrar y las carpetas', async () => {
    const archivo = crear();
    await archivo.controller.updateNode('n1', { name: 'b.pdf' }, user);
    await archivo.controller.updateNode('n1', { title: 'T' }, user);
    expect(archivo.updateNode).toHaveBeenCalledTimes(2);

    const carpeta = crear(true);
    await carpeta.controller.updateNode('f1', { name: 'Contratos' }, user);
    expect(carpeta.updateNode).toHaveBeenCalledTimes(1);
  });
});
