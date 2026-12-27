import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoNodesExtendedService } from './alfresco-nodes-extended.service';
import { AlfrescoThumbnailService } from './alfresco-thumbnail.service';

function setup(download: ReturnType<typeof vi.fn>) {
  const nodes = {
    downloadRenditionContent: download,
    createRendition: vi.fn().mockResolvedValue(undefined),
  };
  const service = new AlfrescoThumbnailService(
    nodes as unknown as AlfrescoNodesExtendedService,
  );
  return { nodes, service };
}

describe('AlfrescoThumbnailService', () => {
  it('devuelve la rendición existente sin solicitar otra', async () => {
    const content = { contentType: 'image/png' };
    const { nodes, service } = setup(vi.fn().mockResolvedValue(content));

    await expect(service.download('n1')).resolves.toBe(content);
    expect(nodes.createRendition).not.toHaveBeenCalled();
  });

  it('solicita la generación cuando todavía no existe', async () => {
    const { nodes, service } = setup(
      vi.fn().mockRejectedValue(new NotFoundException()),
    );

    await expect(service.download('n1')).rejects.toThrow(NotFoundException);
    expect(nodes.createRendition).toHaveBeenCalledWith('n1', 'doclib');
  });

  it('usa la rendición grande cuando se permite', async () => {
    const download = vi.fn().mockResolvedValue({});
    const { service } = setup(download);

    await service.download('n1', true);
    expect(download).toHaveBeenCalledWith('n1', 'imgpreview');
  });

  it('propaga otros errores sin solicitar la rendición', async () => {
    const { nodes, service } = setup(
      vi.fn().mockRejectedValue(new ForbiddenException()),
    );

    await expect(service.download('n1')).rejects.toThrow(ForbiddenException);
    expect(nodes.createRendition).not.toHaveBeenCalled();
  });
});
