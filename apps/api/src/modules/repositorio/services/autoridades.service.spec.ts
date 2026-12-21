import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import { AutoridadesService } from './autoridades.service';

describe('AutoridadesService', () => {
  let service: AutoridadesService;
  let alfrescoService: {
    listGroups: ReturnType<typeof vi.fn>;
    listAllPeople: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    alfrescoService = {
      listGroups: vi.fn(),
      listAllPeople: vi.fn(),
    };

    service = new AutoridadesService(
      alfrescoService as unknown as AlfrescoService,
    );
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
});
