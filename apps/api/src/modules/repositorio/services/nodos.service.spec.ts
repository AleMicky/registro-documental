import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuditoriaService } from '../../auditoria';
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

  it('audita quién crea, edita y elimina una carpeta', async () => {
    const carpeta = { id: 'c1', name: '2026', parentId: 'p1' };
    const alfresco = {
      createFolder: () => Promise.resolve(carpeta),
      updateNode: () => Promise.resolve(carpeta),
      getNode: () => Promise.resolve(carpeta),
      deleteNode: vi.fn(),
    };
    const registrar = vi.fn();
    const conAuditoria = new NodosService(
      alfresco as unknown as AlfrescoService,
      { registrar } as unknown as AuditoriaService,
    );

    await conAuditoria.createFolder(
      { parentId: 'p1', name: '2026', description: 'D' },
      'ana',
    );
    await conAuditoria.updateFolder('c1', { description: 'E' }, 'ana');
    await conAuditoria.deleteFolder('c1', false, 'ana');

    expect(
      registrar.mock.calls.map(([e]) => [
        e.usuario,
        e.accion,
        e.nodosModificados,
      ]),
    ).toEqual([
      ['ana', 'CARPETA_CREADA', ['c1', 'p1']],
      ['ana', 'CARPETA_ACTUALIZADA', ['c1']],
      ['ana', 'CARPETA_ELIMINADA', ['p1']],
    ]);
  });
});
