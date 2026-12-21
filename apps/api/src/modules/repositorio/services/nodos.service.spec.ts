import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import { NodosService } from './nodos.service';

describe('NodosService', () => {
  let service: NodosService;
  let alfrescoService: {
    updateNodePermissions: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    alfrescoService = {
      updateNodePermissions: vi.fn(),
    };

    service = new NodosService(alfrescoService as unknown as AlfrescoService);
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
