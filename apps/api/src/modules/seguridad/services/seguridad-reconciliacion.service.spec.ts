import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { KeycloakAdminService } from '../../../integrations/keycloak';
import { SeguridadReconciliacionService } from './seguridad-reconciliacion.service';

function setup() {
  const user = (username: string) => ({
    id: username,
    username,
    firstName: username,
    enabled: true,
  });
  const keycloak = {
    listAllUsers: vi.fn().mockResolvedValue([user('ana'), user('luis')]),
    listGroups: vi
      .fn()
      .mockResolvedValue([{ id: 'g-1', name: 'Legal', path: '/Legal' }]),
    getGroupMembers: vi.fn().mockResolvedValue([user('ana')]),
  };
  const alfresco = {
    listAllPeople: vi.fn().mockResolvedValue([
      { id: 'ana', firstName: 'Otro', enabled: true },
      { id: 'luis', firstName: 'luis', enabled: true },
    ]),
    listGroups: vi.fn().mockResolvedValue({
      items: [{ id: 'GROUP_LEGAL', displayName: 'Legal' }],
    }),
    toAlfrescoGroupId: () => 'GROUP_LEGAL',
    listGroupPersonIds: vi.fn().mockResolvedValue(['luis']),
    updateUser: vi.fn(),
    addGroupMember: vi.fn(),
    removeGroupMember: vi.fn(),
  };
  const service = new SeguridadReconciliacionService(
    keycloak as unknown as KeycloakAdminService,
    alfresco as unknown as AlfrescoService,
  );
  return {
    service,
    alfresco,
    keycloak: Object.assign(keycloak, {
      getUserById: vi.fn().mockResolvedValue(user('ana')),
    }),
  };
}

describe('SeguridadReconciliacionService', () => {
  it('corrige datos y altas sin retirar miembros si no está habilitado', async () => {
    const { service, alfresco } = setup();

    const result = await service.ejecutarReconciliacion({
      quitarSobrantes: false,
    });

    expect(alfresco.updateUser).toHaveBeenCalledWith(
      'ana',
      expect.objectContaining({ firstName: 'ana' }),
    );
    expect(alfresco.addGroupMember).toHaveBeenCalledWith(
      'GROUP_LEGAL',
      'ana',
      'PERSON',
    );
    expect(alfresco.removeGroupMember).not.toHaveBeenCalled();
    expect(result.failedCount).toBe(0);
  });

  it('retira el miembro sobrante en la reconciliación manual', async () => {
    const { service, alfresco } = setup();

    await service.ejecutarReconciliacion();

    expect(alfresco.removeGroupMember).toHaveBeenCalledWith(
      'GROUP_LEGAL',
      'luis',
    );
  });
});
