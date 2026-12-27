import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import { NodosService } from './nodos.service';

describe('NodosService', () => {
  let service: NodosService;
  let alfrescoService: {
    updateNodePermissions: ReturnType<typeof vi.fn>;
    listChildren: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    alfrescoService = {
      updateNodePermissions: vi.fn(),
      listChildren: vi.fn(),
    };

    service = new NodosService(alfrescoService as unknown as AlfrescoService);
  });

  it('marca las carpetas con acceso personalizado sin exponer sus reglas', async () => {
    const rule = { authorityId: 'GROUP_LEGAL', name: 'Editor' };
    alfrescoService.listChildren.mockResolvedValueOnce({
      items: [
        { id: 'igual', permissions: { isInheritanceEnabled: true } },
        { id: 'propias', permissions: { locallySet: [rule] } },
        { id: 'cortada', permissions: { isInheritanceEnabled: false } },
      ],
      pagination: {},
    });

    const result = await service.listNodeChildren('docLib', {
      onlyFolders: true,
    });

    expect(result.items).toEqual([
      { id: 'igual', accesoPersonalizado: false },
      { id: 'propias', accesoPersonalizado: true },
      { id: 'cortada', accesoPersonalizado: true },
    ]);
  });

  it('actualiza herencia y permisos locales ACL de un nodo', async () => {
    alfrescoService.updateNodePermissions.mockResolvedValueOnce({
      nodeId: 'folder-secret',
      name: 'Reservados',
      nodeType: 'cm:folder',
      isFolder: true,
      path: '/Company Home/Sites/legal/documentLibrary/Reservados',
      isInheritanceEnabled: false,
      inherited: [],
      locallySet: [
        {
          authorityId: 'GROUP_DIRECTORIO',
          name: 'Coordinator',
          accessStatus: 'ALLOWED',
        },
      ],
      settable: [
        'Coordinator',
        'Collaborator',
        'Contributor',
        'Editor',
        'Consumer',
      ],
    });

    const result = await service.updateNodePermissions('folder-secret', {
      isInheritanceEnabled: false,
      locallySet: [
        {
          authorityId: 'GROUP_DIRECTORIO',
          name: 'Coordinator',
          accessStatus: 'ALLOWED',
        },
      ],
    });

    expect(result.isInheritanceEnabled).toBe(false);
    expect(result.locallySet).toHaveLength(1);
    expect(alfrescoService.updateNodePermissions).toHaveBeenCalledWith(
      'folder-secret',
      {
        isInheritanceEnabled: false,
        locallySet: [
          {
            authorityId: 'GROUP_DIRECTORIO',
            name: 'Coordinator',
            accessStatus: 'ALLOWED',
          },
        ],
      },
    );
  });
});
