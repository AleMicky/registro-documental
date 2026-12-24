import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { KeycloakAdminService } from '../../../integrations/keycloak';
import { SeguridadAutoProteccionService } from './seguridad-auto-proteccion.service';

const admin = { id: 'r-1', name: 'registro_admin' };
const operador = { id: 'r-2', name: 'registro_operador' };

function makeService(options: {
  direct?: { id: string; name: string; composite?: boolean }[];
  userGroups?: string[];
  groupRoles?: Record<string, { id: string; name: string }[]>;
}) {
  const keycloakAdmin = {
    getConfig: () => ({ adminRoles: ['registro_admin'] }),
    getUserRealmRoles: vi.fn().mockResolvedValue(options.direct ?? []),
    getUserGroups: vi
      .fn()
      .mockResolvedValue((options.userGroups ?? []).map((id) => ({ id }))),
    listGroups: vi
      .fn()
      .mockResolvedValue([{ id: 'padre', subGroups: [{ id: 'hijo' }] }]),
    getGroupRealmRoles: vi.fn((id: string) =>
      Promise.resolve(options.groupRoles?.[id] ?? []),
    ),
    getRealmRoleComposites: vi.fn().mockResolvedValue([admin]),
  };

  return new SeguridadAutoProteccionService(
    keycloakAdmin as unknown as KeycloakAdminService,
    {} as AlfrescoService,
  );
}

describe('SeguridadAutoProteccionService', () => {
  it('impide quitarse el único rol de administrador directo', async () => {
    const service = makeService({ direct: [admin] });

    await expect(
      service.assertConservaAdmin('yo', { directRoles: [operador] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('permite el cambio si el rol se conserva por un grupo padre', async () => {
    const service = makeService({
      direct: [admin],
      userGroups: ['hijo'],
      groupRoles: { padre: [admin] },
    });

    await expect(
      service.assertConservaAdmin('yo', { directRoles: [] }),
    ).resolves.toBeUndefined();
  });

  it('impide eliminar el grupo padre que da el acceso', async () => {
    const service = makeService({
      userGroups: ['hijo'],
      groupRoles: { padre: [admin] },
    });

    await expect(
      service.assertConservaAdmin('yo', { deletedGroupId: 'padre' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('impide quitar el rol al grupo del que se hereda', async () => {
    const service = makeService({
      userGroups: ['padre'],
      groupRoles: { padre: [admin] },
    });

    await expect(
      service.assertConservaAdmin('yo', {
        groupRoles: { groupId: 'padre', roles: [] },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('reconoce el acceso heredado de un rol compuesto', async () => {
    const service = makeService({
      direct: [admin, { id: 'r-3', name: 'jefatura', composite: true }],
    });

    await expect(
      service.assertConservaAdmin('yo', {
        directRoles: [
          { id: 'r-3', name: 'jefatura', composite: true } as never,
        ],
      }),
    ).resolves.toBeUndefined();
  });
});
