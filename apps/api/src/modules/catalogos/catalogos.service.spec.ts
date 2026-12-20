import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../integrations/alfresco';
import { DocumentoEstado, type Documento } from '../documentos/entities/documento.entity';
import { CatalogosService } from './catalogos.service';
import type { CatArea } from './entities/cat-area.entity';
import type { CatPlantillaCarpeta } from './entities/cat-plantilla-carpeta.entity';
import {
  DisposicionFinal,
  type CatTipoDocumental,
} from './entities/cat-tipo-documental.entity';

describe('CatalogosService', () => {
  let service: CatalogosService;
  let areaRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let tipoRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let plantillaRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let documentoRepo: {
    find: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    listChildren: ReturnType<typeof vi.fn>;
    createFolder: ReturnType<typeof vi.fn>;
    updateNodePermissions: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    areaRepo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((d: Partial<CatArea>) => d as CatArea),
      save: vi.fn((e: CatArea) => Promise.resolve(Object.assign({ id: 'area-1' }, e))),
      remove: vi.fn(),
    };
    tipoRepo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((d: Partial<CatTipoDocumental>) => d as CatTipoDocumental),
      save: vi.fn((e: CatTipoDocumental) =>
        Promise.resolve(Object.assign({ id: 'tipo-1' }, e)),
      ),
      remove: vi.fn(),
    };
    plantillaRepo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((d: Partial<CatPlantillaCarpeta>) => d as CatPlantillaCarpeta),
      save: vi.fn((e: CatPlantillaCarpeta) =>
        Promise.resolve(Object.assign({ id: 'pl-1' }, e)),
      ),
      remove: vi.fn(),
    };
    documentoRepo = {
      find: vi.fn(),
      createQueryBuilder: vi.fn(),
    };
    alfrescoService = {
      listChildren: vi.fn(),
      createFolder: vi.fn(),
      updateNodePermissions: vi.fn(),
    };

    service = new CatalogosService(
      areaRepo as unknown as Repository<CatArea>,
      tipoRepo as unknown as Repository<CatTipoDocumental>,
      plantillaRepo as unknown as Repository<CatPlantillaCarpeta>,
      documentoRepo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
    );
  });

  it('sugiere el siguiente correlativo incremental según el prefijo del tipo documental', async () => {
    const year = new Date().getFullYear();
    tipoRepo.findOne.mockResolvedValueOnce({
      codigo: 'RESOLUCION',
      prefijoCodigo: 'RES',
    });

    const qb = {
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValueOnce([
        { codigo: `RES-${year}-0001` },
        { codigo: `RES-${year}-0012` },
      ]),
    };
    documentoRepo.createQueryBuilder.mockReturnValueOnce(qb);

    const suggested = await service.sugerirCodigo('RESOLUCION');
    expect(suggested.codigoSugerido).toBe(`RES-${year}-0013`);
  });

  it('detecta alertas de retención vencidas según plazoRetencionAnios', async () => {
    tipoRepo.find.mockResolvedValueOnce([
      {
        codigo: 'MEMORANDUM',
        nombre: 'Memorándum',
        plazoRetencionAnios: 2,
        disposicionFinal: DisposicionFinal.ELIMINAR,
        activo: true,
      },
    ]);

    const oldDate = new Date();
    oldDate.setFullYear(oldDate.getFullYear() - 3);

    documentoRepo.find.mockResolvedValueOnce([
      {
        id: 'doc-old',
        codigo: 'MEM-2023-0001',
        titulo: 'Memo vencido',
        area: 'Gerencia Legal',
        tipoDocumental: 'MEMORANDUM',
        estado: DocumentoEstado.ACTIVO,
        createdAt: oldDate,
      },
    ]);

    const alertas = await service.getRetencionAlertas(90);
    expect(alertas.totalVencidos).toBe(1);
    expect(alertas.items[0].estadoAlerta).toBe('VENCIDO');
    expect(alertas.items[0].disposicionFinal).toBe(DisposicionFinal.ELIMINAR);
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
