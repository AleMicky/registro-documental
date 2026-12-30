import { describe, expect, it, vi } from 'vitest';
import { NodosAccionesService } from './nodos-acciones.service';

describe('NodosAccionesService', () => {
  const createDeps = () => {
    const alfrescoService = {
      getNode: vi.fn(),
      moveNode: vi.fn(),
      listVersions: vi.fn(),
      downloadVersionContent: vi.fn(),
      downloadContent: vi.fn(),
    };
    const nodesExtended = {
      copyNode: vi.fn(),
      lockNode: vi.fn(),
      unlockNode: vi.fn(),
      revertVersion: vi.fn(),
      deleteVersion: vi.fn(),
      listRenditions: vi.fn(),
      createRendition: vi.fn(),
      downloadRenditionContent: vi.fn(),
      createDownloadZip: vi.fn(),
      getDownloadStatus: vi.fn(),
    };
    const auditoriaService = {
      registrar: vi.fn().mockResolvedValue(undefined),
    };
    const service = new NodosAccionesService(
      alfrescoService as never,
      nodesExtended as never,
      auditoriaService as never,
    );
    return { service, alfrescoService, nodesExtended, auditoriaService };
  };

  it('mueve un nodo y registra auditoría', async () => {
    const { service, alfrescoService, auditoriaService } = createDeps();
    alfrescoService.moveNode.mockResolvedValue({ id: 'n1', name: 'doc.pdf' });

    const result = await service.moveNode(
      'n1',
      { targetParentId: 'folder-2' },
      'admin',
    );

    expect(result.id).toBe('n1');
    expect(alfrescoService.moveNode).toHaveBeenCalledWith('n1', 'folder-2', undefined);
    expect(auditoriaService.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'NODO_MOVIDO', recursoId: 'n1' }),
    );
  });

  it('no mueve ni copia hacia un nombre con formato no permitido', async () => {
    const { alfrescoService, nodesExtended } = createDeps();
    alfrescoService.getNode.mockResolvedValue({ name: 'a.pdf' });
    const assertRenameAllowed = vi.fn().mockRejectedValue(new Error('formato'));
    const service = new NodosAccionesService(
      alfrescoService as never,
      nodesExtended as never,
      undefined,
      { assertRenameAllowed } as never,
    );
    const dto = { targetParentId: 'f2', name: 'a.exe' };

    await expect(service.moveNode('n1', dto, 'u')).rejects.toThrow('formato');
    await expect(service.copyNode('n1', dto, 'u')).rejects.toThrow('formato');
    expect(assertRenameAllowed).toHaveBeenCalledWith('a.pdf', 'a.exe');
    expect(alfrescoService.moveNode).not.toHaveBeenCalled();
    expect(nodesExtended.copyNode).not.toHaveBeenCalled();
  });

  it('copia, bloquea y desbloquea nodos registrando auditoría', async () => {
    const { service, nodesExtended, auditoriaService } = createDeps();
    nodesExtended.copyNode.mockResolvedValue({ id: 'n2', name: 'copia.pdf' });
    nodesExtended.lockNode.mockResolvedValue({ id: 'n2', name: 'copia.pdf', isLocked: true });
    nodesExtended.unlockNode.mockResolvedValue({ id: 'n2', name: 'copia.pdf', isLocked: false });

    await service.copyNode('n1', { targetParentId: 'f2', name: 'copia.pdf' }, 'admin');
    await service.lockNode('n2', { type: 'FULL' }, 'admin');
    await service.unlockNode('n2', 'admin');

    expect(nodesExtended.copyNode).toHaveBeenCalledWith('n1', 'f2', 'copia.pdf');
    expect(nodesExtended.lockNode).toHaveBeenCalledWith('n2', { type: 'FULL' });
    expect(nodesExtended.unlockNode).toHaveBeenCalledWith('n2');
    expect(auditoriaService.registrar).toHaveBeenCalledTimes(3);
  });

  it('revierte y elimina versiones correctamente', async () => {
    const { service, nodesExtended, auditoriaService } = createDeps();
    nodesExtended.revertVersion.mockResolvedValue({ id: '2.0', name: 'doc.pdf' });
    nodesExtended.deleteVersion.mockResolvedValue(undefined);

    const reverted = await service.revertVersion('n1', '1.0', { majorVersion: true }, 'admin');
    await service.deleteVersion('n1', '1.0', 'admin');

    expect(reverted.id).toBe('2.0');
    expect(nodesExtended.deleteVersion).toHaveBeenCalledWith('n1', '1.0');
    expect(auditoriaService.registrar).toHaveBeenCalledTimes(2);
  });
});
