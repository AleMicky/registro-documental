import { describe, expect, it, vi } from 'vitest';
import { AuditoriaAlfrescoService } from './auditoria-alfresco.service';

describe('AuditoriaAlfrescoService', () => {
  it('actualiza estado de aplicación de auditoría y registra evento', async () => {
    const auditDiscovery = {
      listAuditApplications: vi.fn().mockResolvedValue([{ id: 'alfresco-access', isEnabled: true }]),
      updateAuditApplication: vi.fn().mockResolvedValue({ id: 'alfresco-access', isEnabled: false }),
      listAuditEntries: vi.fn(),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new AuditoriaAlfrescoService(
      auditDiscovery as never,
      auditoria as never,
    );

    const updated = await service.updateApplication(
      'alfresco-access',
      { isEnabled: false },
      'admin',
    );
    expect(updated.isEnabled).toBe(false);
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'ALFRESCO_AUDIT_APP_ACTUALIZADA' }),
    );
  });
});
