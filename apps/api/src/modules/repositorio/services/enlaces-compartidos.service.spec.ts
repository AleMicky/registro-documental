import { describe, expect, it, vi } from 'vitest';
import { EnlacesCompartidosService } from './enlaces-compartidos.service';

describe('EnlacesCompartidosService', () => {
  it('crea y revoca enlaces compartidos registrando auditoría', async () => {
    const sharedLinks = {
      listSharedLinks: vi.fn(),
      createSharedLink: vi.fn().mockResolvedValue({
        id: 'sh-1',
        nodeId: 'n-1',
        name: 'contrato.pdf',
      }),
      deleteSharedLink: vi.fn().mockResolvedValue(undefined),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new EnlacesCompartidosService(
      sharedLinks as never,
      auditoria as never,
    );

    const created = await service.createSharedLink({ nodeId: 'n-1' }, 'admin');
    expect(created.id).toBe('sh-1');

    await service.deleteSharedLink('sh-1', 'admin');
    expect(sharedLinks.deleteSharedLink).toHaveBeenCalledWith('sh-1');
    expect(auditoria.registrar).toHaveBeenCalledTimes(2);
  });
});
