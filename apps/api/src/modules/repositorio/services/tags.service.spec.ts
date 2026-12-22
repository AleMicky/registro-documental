import { describe, expect, it, vi } from 'vitest';
import { TagsService } from './tags.service';

describe('TagsService', () => {
  it('lista y actualiza etiquetas registrando auditoría', async () => {
    const collaboration = {
      listTags: vi.fn().mockResolvedValue({ items: [{ id: 't1', tag: 'legal' }], pagination: { count: 1 } }),
      updateTag: vi.fn().mockResolvedValue({ id: 't1', tag: 'juridico' }),
      listNodeTags: vi.fn(),
      addNodeTag: vi.fn(),
      removeNodeTag: vi.fn(),
    };
    const auditoria = { registrar: vi.fn().mockResolvedValue(undefined) };
    const service = new TagsService(collaboration as never, auditoria as never);

    const list = await service.listTags({ skipCount: 0, maxItems: 50 });
    expect(list.items).toHaveLength(1);

    const updated = await service.updateTag('t1', { tag: 'juridico' }, 'admin');
    expect(updated.tag).toBe('juridico');
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'TAG_RENOMBRADO', recursoId: 't1' }),
    );
  });
});
