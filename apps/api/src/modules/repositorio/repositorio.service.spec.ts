import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../integrations/alfresco';
import { RepositorioService } from './repositorio.service';

describe('RepositorioService', () => {
  let service: RepositorioService;
  let alfrescoService: {
    listSites: ReturnType<typeof vi.fn>;
    getSite: ReturnType<typeof vi.fn>;
    createSite: ReturnType<typeof vi.fn>;
    updateSite: ReturnType<typeof vi.fn>;
    deleteSite: ReturnType<typeof vi.fn>;
    listSiteGroupMembers: ReturnType<typeof vi.fn>;
    listSiteMembers: ReturnType<typeof vi.fn>;
    addSiteGroupMember: ReturnType<typeof vi.fn>;
    updateSiteGroupMemberRole: ReturnType<typeof vi.fn>;
    removeSiteGroupMember: ReturnType<typeof vi.fn>;
    addSiteMember: ReturnType<typeof vi.fn>;
    updateSiteMemberRole: ReturnType<typeof vi.fn>;
    removeSiteMember: ReturnType<typeof vi.fn>;
    listChildren: ReturnType<typeof vi.fn>;
    createFolder: ReturnType<typeof vi.fn>;
    updateNode: ReturnType<typeof vi.fn>;
    deleteNode: ReturnType<typeof vi.fn>;
    getNodePermissions: ReturnType<typeof vi.fn>;
    updateNodePermissions: ReturnType<typeof vi.fn>;
    listGroups: ReturnType<typeof vi.fn>;
    listAllPeople: ReturnType<typeof vi.fn>;
    listDeletedNodes: ReturnType<typeof vi.fn>;
    restoreDeletedNode: ReturnType<typeof vi.fn>;
    purgeDeletedNode: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    alfrescoService = {
      listSites: vi.fn(),
      getSite: vi.fn(),
      createSite: vi.fn(),
      updateSite: vi.fn(),
      deleteSite: vi.fn(),
      listSiteGroupMembers: vi.fn(),
      listSiteMembers: vi.fn(),
      addSiteGroupMember: vi.fn(),
      updateSiteGroupMemberRole: vi.fn(),
      removeSiteGroupMember: vi.fn(),
      addSiteMember: vi.fn(),
      updateSiteMemberRole: vi.fn(),
      removeSiteMember: vi.fn(),
      listChildren: vi.fn(),
      createFolder: vi.fn(),
      updateNode: vi.fn(),
      deleteNode: vi.fn(),
      getNodePermissions: vi.fn(),
      updateNodePermissions: vi.fn(),
      listGroups: vi.fn(),
      listAllPeople: vi.fn(),
      listDeletedNodes: vi.fn(),
      restoreDeletedNode: vi.fn(),
      purgeDeletedNode: vi.fn(),
    };

    service = new RepositorioService(
      alfrescoService as unknown as AlfrescoService,
    );
  });

  it('genera slug automáticamente al crear un sitio sin ID explícito', async () => {
    alfrescoService.createSite.mockResolvedValueOnce({
      id: 'gerencia-tecnica-y-obras',
      title: 'Gerencia Técnica y Obras',
      visibility: 'PRIVATE',
      documentLibraryId: 'doclib-1',
    });

    const created = await service.createSitio({
      title: 'Gerencia Técnica y Obras',
      visibility: 'PRIVATE',
    });

    expect(alfrescoService.createSite).toHaveBeenCalledWith({
      id: 'gerencia-tecnica-y-obras',
      title: 'Gerencia Técnica y Obras',
      description: undefined,
      visibility: 'PRIVATE',
    });
    expect(created.id).toBe('gerencia-tecnica-y-obras');
  });

  it('filtra sitios por término de búsqueda en título o ID', async () => {
    alfrescoService.listSites.mockResolvedValueOnce({
      items: [
        {
          id: 'gerencia-legal',
          title: 'Gerencia Legal',
          visibility: 'PRIVATE',
          documentLibraryId: 'd1',
        },
        {
          id: 'archivo-central',
          title: 'Archivo Central',
          visibility: 'PRIVATE',
          documentLibraryId: 'd2',
        },
      ],
      pagination: {
        count: 2,
        hasMoreItems: false,
        totalItems: 2,
        skipCount: 0,
        maxItems: 100,
      },
    });

    const result = await service.listSitios({ search: 'legal' });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('gerencia-legal');
  });

  it('filtra grupos internos de sitios y usuarios de sistema al listar autoridades', async () => {
    alfrescoService.listGroups.mockResolvedValueOnce({
      items: [
        { id: 'GROUP_GERENCIA_LEGAL', displayName: 'Gerencia Legal' },
        { id: 'GROUP_site_legal_SiteManager', displayName: 'site_legal' },
        { id: 'GROUP_EMAIL_CONTRIBUTORS', displayName: 'Email' },
      ],
      pagination: {
        count: 3,
        hasMoreItems: false,
        skipCount: 0,
        maxItems: 200,
      },
    });
    alfrescoService.listAllPeople.mockResolvedValueOnce([
      { id: 'juan.perez', firstName: 'Juan', displayName: 'Juan Pérez' },
      { id: 'guest', firstName: 'Guest', displayName: 'Guest' },
      { id: 'System', firstName: 'System', displayName: 'System' },
    ]);

    const autoridades = await service.listAutoridades();

    expect(autoridades.groups.map((g) => g.id)).toEqual([
      'GROUP_GERENCIA_LEGAL',
      'GROUP_EVERYONE',
    ]);
    expect(autoridades.users.map((u) => u.id)).toEqual(['juan.perez']);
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
      settable: ['Coordinator', 'Collaborator', 'Contributor', 'Editor', 'Consumer'],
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
