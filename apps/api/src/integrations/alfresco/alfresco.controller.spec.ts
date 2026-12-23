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
