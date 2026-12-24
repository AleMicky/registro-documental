import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { KeycloakAdminService } from '../../../integrations/keycloak';
import { SeguridadReconciliacionMiembrosService } from './seguridad-reconciliacion-miembros.service';

describe('reconciliación de miembros de grupo', () => {
  it('detecta altas pendientes y solo retira cuentas gestionadas en Keycloak', async () => {
    const service = new SeguridadReconciliacionMiembrosService(
      {
        getGroupMembers: vi.fn().mockResolvedValue([{ username: 'ana' }]),
      } as unknown as KeycloakAdminService,
      {
        toAlfrescoGroupId: () => 'GROUP_LEGAL',
        listGroupPersonIds: vi
          .fn()
          .mockResolvedValue(['luis', 'externo', 'admin']),
      } as unknown as AlfrescoService,
    );

    const issues = await service.diagnosticar(
      [{ id: 'g-1', name: 'Legal', path: '/Legal' }],
      new Set(['ana', 'luis', 'admin']),
    );

    expect(issues.map((i) => [i.username, i.issueType])).toEqual([
      ['ana', 'missing_member'],
      ['luis', 'extra_member'],
    ]);
  });
});
