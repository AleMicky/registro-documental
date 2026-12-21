import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { CatPlantillaCarpeta } from '../entities/cat-plantilla-carpeta.entity';
import { PlantillasService } from './plantillas.service';

describe('PlantillasService', () => {
  let service: PlantillasService;
  let plantillaRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    listChildren: ReturnType<typeof vi.fn>;
    createFolder: ReturnType<typeof vi.fn>;
    updateNodePermissions: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    plantillaRepo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn(
        (d: Partial<CatPlantillaCarpeta>) => d as CatPlantillaCarpeta,
      ),
      save: vi.fn((e: CatPlantillaCarpeta) =>
        Promise.resolve(Object.assign({ id: 'pl-1' }, e)),
      ),
      remove: vi.fn(),
    };
    alfrescoService = {
      listChildren: vi.fn(),
      createFolder: vi.fn(),
      updateNodePermissions: vi.fn(),
    };

    service = new PlantillasService(
      plantillaRepo as unknown as Repository<CatPlantillaCarpeta>,
      alfrescoService as unknown as AlfrescoService,
    );
  });

  it('aplica plantilla creando subcarpetas nuevas y rompiendo herencia donde corresponda', async () => {
    plantillaRepo.findOne.mockResolvedValueOnce({
      id: 'pl-1',
      nombre: 'Contratación',
      estructura: [
        { name: '01_Convocatoria' },
        { name: '02_Reservada', breakInheritance: true },
      ],
    });

    alfrescoService.listChildren.mockResolvedValueOnce({
      items: [{ id: 'existing-1', name: '01_Convocatoria' }],
    });
    alfrescoService.createFolder.mockResolvedValueOnce({
      id: 'created-2',
      name: '02_Reservada',
    });
    alfrescoService.updateNodePermissions.mockResolvedValueOnce({});

    const res = await service.applyPlantilla('pl-1', {
      targetFolderId: 'site-doclib',
    });

    expect(res.skippedExistingCount).toBe(1);
    expect(res.createdCount).toBe(1);
    expect(res.aclAppliedCount).toBe(1);
    expect(alfrescoService.updateNodePermissions).toHaveBeenCalledWith(
      'created-2',
      { isInheritanceEnabled: false, locallySet: undefined },
    );
  });
});
