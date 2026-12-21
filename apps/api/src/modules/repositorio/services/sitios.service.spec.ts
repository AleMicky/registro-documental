import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import { SitiosService } from './sitios.service';

describe('SitiosService', () => {
  let service: SitiosService;
  let alfrescoService: {
    listSites: ReturnType<typeof vi.fn>;
    createSite: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    alfrescoService = {
      listSites: vi.fn(),
      createSite: vi.fn(),
    };

    service = new SitiosService(alfrescoService as unknown as AlfrescoService);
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
});
