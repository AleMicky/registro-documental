import { Injectable } from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { RepositorioAutoridadesResponse } from '../types/repositorio.types';

const SYSTEM_USERNAMES = new Set(['guest', 'system']);

@Injectable()
export class AutoridadesService {
  constructor(private readonly alfrescoService: AlfrescoService) {}

  async listAutoridades(): Promise<RepositorioAutoridadesResponse> {
    const [groupsResponse, people] = await Promise.all([
      this.alfrescoService.listGroups({ maxItems: 200 }),
      this.alfrescoService.listAllPeople(100),
    ]);

    const filteredGroups = groupsResponse.items
      .filter((group) => {
        if (group.id.startsWith('GROUP_site_')) return false;
        if (group.id === 'GROUP_EMAIL_CONTRIBUTORS') return false;
        return true;
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));

    const hasEveryone = filteredGroups.some((g) => g.id === 'GROUP_EVERYONE');
    if (!hasEveryone) {
      filteredGroups.push({
        id: 'GROUP_EVERYONE',
        displayName: 'Todos los usuarios (GROUP_EVERYONE)',
        isRoot: true,
      });
    }

    const filteredUsers = people
      .filter((person) => !SYSTEM_USERNAMES.has(person.id.toLowerCase()))
      .sort((a, b) =>
        (a.displayName || a.id).localeCompare(b.displayName || b.id, 'es'),
      );

    return {
      groups: filteredGroups,
      users: filteredUsers,
    };
  }
}
