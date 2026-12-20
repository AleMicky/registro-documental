import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../integrations/alfresco';
import type { AuthenticatedUser } from '../auth';
import type { CatalogosService } from '../catalogos';
import { Expediente, ExpedienteEstado } from './entities/expediente.entity';
import { ExpedientesService } from './expedientes.service';

const mockUser: AuthenticatedUser = {
  sub: 'user-1',
  username: 'alejandro.mamani',
  email: 'alejandro.mamani@ende.bo',
  name: 'Alejandro Mamani',
  roles: ['admin'],
};

describe('ExpedientesService', () => {
  let service: ExpedientesService;
  let repo: {
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    isAppAdmin: ReturnType<typeof vi.fn>;
    listUserSites: ReturnType<typeof vi.fn>;
    assertUserNodePermission: ReturnType<typeof vi.fn>;
    createFolder: ReturnType<typeof vi.fn>;
    updateNode: ReturnType<typeof vi.fn>;
    deleteNode: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
      findOne: vi.fn(),
      create: vi.fn((data: Partial<Expediente>) => data as Expediente),
      save: vi.fn((entity: Expediente) =>
        Promise.resolve(Object.assign({ id: 'exp-uuid-1' }, entity)),
      ),
      remove: vi.fn(),
    };

    alfrescoService = {
      isAppAdmin: vi.fn(() => true),
      listUserSites: vi.fn(() => Promise.resolve([])),
      assertUserNodePermission: vi.fn(() => Promise.resolve({})),
      createFolder: vi.fn(),
      updateNode: vi.fn(),
      deleteNode: vi.fn(),
    };

    service = new ExpedientesService(
      repo as unknown as Repository<Expediente>,
      alfrescoService as unknown as AlfrescoService,
    );
  });

  it('crea carpeta en Alfresco y registra el expediente en PostgreSQL', async () => {
    repo.findOne.mockResolvedValueOnce(null);
    alfrescoService.createFolder.mockResolvedValueOnce({
      id: 'alf-folder-1',
      name: 'EXP-2026-0001',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
      path: { name: '/Company Home/Expedientes/2026' },
    });

    const result = await service.create(
      {
        codigo: 'EXP-2026-0001',
        titulo: 'Mantenimiento 2026',
        descripcion: 'Carpeta principal',
      },
      mockUser,
    );

    expect(alfrescoService.createFolder).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'EXP-2026-0001',
        title: 'Mantenimiento 2026',
        description: 'Carpeta principal',
      }),
    );
    expect(result.alfrescoFolderId).toBe('alf-folder-1');
    expect(result.alfrescoPath).toBe(
      '/Company Home/Expedientes/2026/EXP-2026-0001',
    );
    expect(result.estado).toBe(ExpedienteEstado.BORRADOR);
    expect(result.creadoPor).toBe('alejandro.mamani');
  });

  it('lanza ConflictException si ya existe un expediente con el mismo código', async () => {
    repo.findOne.mockResolvedValueOnce({ id: 'exp-1', codigo: 'EXP-2026-0001' });

    await expect(
      service.create(
        { codigo: 'EXP-2026-0001', titulo: 'Duplicado' },
        mockUser,
      ),
    ).rejects.toThrow(ConflictException);

    expect(alfrescoService.createFolder).not.toHaveBeenCalled();
  });

  it('revierte la carpeta en Alfresco si falla el guardado en PostgreSQL', async () => {
    repo.findOne.mockResolvedValueOnce(null);
    alfrescoService.createFolder.mockResolvedValueOnce({
      id: 'alf-folder-orphan',
      name: 'EXP-2026-0002',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
    });
    repo.save.mockRejectedValueOnce(new Error('DB write error'));
    alfrescoService.deleteNode.mockResolvedValueOnce(undefined);

    await expect(
      service.create(
        { codigo: 'EXP-2026-0002', titulo: 'Con error DB' },
        mockUser,
      ),
    ).rejects.toThrow('DB write error');

    expect(alfrescoService.deleteNode).toHaveBeenCalledWith(
      'alf-folder-orphan',
      true,
    );
  });

  it('sincroniza título/descripción en Alfresco al actualizar expediente', async () => {
    const existing = {
      id: 'exp-uuid-1',
      codigo: 'EXP-2026-0001',
      titulo: 'Antiguo',
      descripcion: null,
      estado: ExpedienteEstado.BORRADOR,
      alfrescoFolderId: 'alf-folder-1',
    } as Expediente;

    repo.findOne.mockResolvedValueOnce(existing);
    alfrescoService.updateNode.mockResolvedValueOnce({ id: 'alf-folder-1' });

    const updated = await service.update(
      'exp-uuid-1',
      { titulo: 'Nuevo Título', estado: ExpedienteEstado.EN_TRAMITE },
      mockUser,
    );

    expect(alfrescoService.updateNode).toHaveBeenCalledWith('alf-folder-1', {
      title: 'Nuevo Título',
      description: undefined,
    });
    expect(updated.titulo).toBe('Nuevo Título');
    expect(updated.estado).toBe(ExpedienteEstado.EN_TRAMITE);
  });

  it('elimina en Alfresco y en BD, tolerando 404 en Alfresco', async () => {
    const existing = {
      id: 'exp-uuid-1',
      alfrescoFolderId: 'alf-folder-gone',
    } as Expediente;

    repo.findOne.mockResolvedValueOnce(existing);
    alfrescoService.deleteNode.mockRejectedValueOnce(
      new NotFoundException('No existe'),
    );

    await service.remove('exp-uuid-1', false);

    expect(alfrescoService.deleteNode).toHaveBeenCalledWith(
      'alf-folder-gone',
      false,
    );
    expect(repo.remove).toHaveBeenCalledWith(existing);
  });

  it('asigna correlativo automático cuando no se envía código al crear expediente', async () => {
    const mockCatalogos = {
      resolverCodigoParaCreacion: vi.fn().mockResolvedValueOnce({
        codigo: 'EXP-2026-0005',
        emitido: {
          serieId: 'serie-exp',
          serieNombre: 'Expedientes Institucionales',
          codigo: 'EXP-2026-0005',
          numero: 5,
          periodo: 2026,
        },
      }),
    };

    const serviceWithCorr = new ExpedientesService(
      repo as unknown as Repository<Expediente>,
      alfrescoService as unknown as AlfrescoService,
      undefined,
      mockCatalogos as unknown as CatalogosService,
    );

    repo.findOne.mockResolvedValueOnce(null);
    alfrescoService.createFolder.mockResolvedValueOnce({
      id: 'alf-folder-auto',
      name: 'EXP-2026-0005',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
      path: { name: '/Company Home/Expedientes/2026' },
    });

    const created = await serviceWithCorr.create(
      { titulo: 'Expediente automático' },
      mockUser,
    );

    expect(created.codigo).toBe('EXP-2026-0005');
    expect(alfrescoService.createFolder).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'EXP-2026-0005' }),
    );
  });
});
