import { BadRequestException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../integrations/alfresco';
import { DocumentoEstado, type Documento } from '../documentos/entities/documento.entity';
import { CatalogosService } from './catalogos.service';
import type { CatArea } from './entities/cat-area.entity';
import type { CatCorrelativoContador } from './entities/cat-correlativo-contador.entity';
import {
  CorrelativoEntidad,
  CorrelativoReinicio,
  type CatCorrelativoSerie,
} from './entities/cat-correlativo-serie.entity';
import {
  MetadatoTipoDato,
  type CatMetadatoCampo,
} from './entities/cat-metadato-campo.entity';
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
  let metadatoCampoRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };
  let correlativoSerieRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let correlativoContadorRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    query: ReturnType<typeof vi.fn>;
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
    metadatoCampoRepo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((d: Partial<CatMetadatoCampo>) => d as CatMetadatoCampo),
      save: vi.fn((e: CatMetadatoCampo) =>
        Promise.resolve(Object.assign({ id: 'meta-1' }, e)),
      ),
      remove: vi.fn(),
      createQueryBuilder: vi.fn(),
    };
    correlativoSerieRepo = {
      find: vi.fn(() => Promise.resolve([])),
      findOne: vi.fn(),
      create: vi.fn((d: Partial<CatCorrelativoSerie>) => d as CatCorrelativoSerie),
      save: vi.fn((e: CatCorrelativoSerie) =>
        Promise.resolve(Object.assign({ id: 'serie-1' }, e)),
      ),
      remove: vi.fn(),
    };
    correlativoContadorRepo = {
      find: vi.fn(() => Promise.resolve([])),
      findOne: vi.fn(() => Promise.resolve(null)),
      query: vi.fn(),
    };

    service = new CatalogosService(
      areaRepo as unknown as Repository<CatArea>,
      tipoRepo as unknown as Repository<CatTipoDocumental>,
      plantillaRepo as unknown as Repository<CatPlantillaCarpeta>,
      documentoRepo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
      undefined,
      metadatoCampoRepo as unknown as Repository<CatMetadatoCampo>,
      correlativoSerieRepo as unknown as Repository<CatCorrelativoSerie>,
      correlativoContadorRepo as unknown as Repository<CatCorrelativoContador>,
    );
  });

  it('sugiere el siguiente correlativo incremental según el prefijo del tipo documental', async () => {
    const year = new Date().getFullYear();
    tipoRepo.findOne.mockResolvedValue({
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

  it('valida y normaliza metadatos dinámicos globales y específicos de tipo documental', async () => {
    tipoRepo.findOne.mockResolvedValueOnce({ id: 'tipo-con', codigo: 'CONTRATO' });

    const qb = {
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValueOnce([
        {
          id: 'm-1',
          tipoDocumentalId: null,
          clave: 'gestion',
          etiqueta: 'Gestión',
          tipoDato: MetadatoTipoDato.NUMERO,
          opciones: [],
          obligatorio: true,
        },
        {
          id: 'm-2',
          tipoDocumentalId: 'tipo-con',
          clave: 'monto',
          etiqueta: 'Monto',
          tipoDato: MetadatoTipoDato.MONEDA,
          opciones: [],
          obligatorio: false,
        },
        {
          id: 'm-3',
          tipoDocumentalId: 'tipo-con',
          clave: 'organo_emisor',
          etiqueta: 'Órgano emisor',
          tipoDato: MetadatoTipoDato.SELECCION,
          opciones: ['Directorio', 'Gerencia General'],
          obligatorio: true,
        },
        {
          id: 'm-4',
          tipoDocumentalId: 'tipo-con',
          clave: 'vigente',
          etiqueta: 'Vigente',
          tipoDato: MetadatoTipoDato.BOOLEANO,
          opciones: [],
          obligatorio: false,
        },
      ]),
    };
    metadatoCampoRepo.createQueryBuilder.mockReturnValueOnce(qb);

    const normalized = await service.validarYNormalizarMetadatos(
      'CONTRATO',
      {
        gestion: '2026',
        monto: '1500,50',
        organo_emisor: 'Directorio',
        vigente: 'true',
      },
      { campo_historico: 'valor-antiguo' },
    );

    expect(normalized).toEqual({
      campo_historico: 'valor-antiguo',
      gestion: 2026,
      monto: 1500.5,
      organo_emisor: 'Directorio',
      vigente: true,
    });
  });

  it('rechaza metadatos inválidos o campos obligatorios faltantes', async () => {
    tipoRepo.findOne.mockResolvedValueOnce({ id: 'tipo-con', codigo: 'CONTRATO' });

    const qb = {
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValueOnce([
        {
          id: 'm-1',
          tipoDocumentalId: 'tipo-con',
          clave: 'numero_contrato',
          etiqueta: 'N° de Contrato',
          tipoDato: MetadatoTipoDato.TEXTO,
          opciones: [],
          obligatorio: true,
        },
        {
          id: 'm-2',
          tipoDocumentalId: 'tipo-con',
          clave: 'fecha_vencimiento',
          etiqueta: 'Fecha de vencimiento',
          tipoDato: MetadatoTipoDato.FECHA,
          opciones: [],
          obligatorio: false,
        },
      ]),
    };
    metadatoCampoRepo.createQueryBuilder.mockReturnValueOnce(qb);

    await expect(
      service.validarYNormalizarMetadatos('CONTRATO', {
        fecha_vencimiento: '20/12/2026',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('formatea plantillas de correlativo limpiando separadores si falta sigla', () => {
    expect(
      service.formatCorrelativo('{PREFIJO}-{SIGLA}-{ANIO}-{SEQ:4}', {
        prefijo: 'inf',
        sigla: 'gleg',
        anio: 2026,
        mes: 5,
        seq: 12,
      }),
    ).toBe('INF-GLEG-2026-0012');

    expect(
      service.formatCorrelativo('{PREFIJO}-{SIGLA}-{ANIO}-{SEQ:4}', {
        prefijo: 'res',
        sigla: null,
        anio: 2026,
        mes: 5,
        seq: 3,
      }),
    ).toBe('RES-2026-0003');
  });

  it('resuelve prioridad (Tipo+Área > Tipo) y emite correlativo atómico', async () => {
    const year = new Date().getFullYear();
    tipoRepo.findOne.mockResolvedValueOnce({ id: 'tipo-inf', codigo: 'INFORME' });
    areaRepo.findOne.mockResolvedValueOnce({
      id: 'area-leg',
      nombre: 'Gerencia Legal',
      sigla: 'GLEG',
    });
    correlativoSerieRepo.find.mockResolvedValueOnce([
      {
        id: 'serie-gen',
        nombre: 'Informes General',
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumentalId: 'tipo-inf',
        areaId: null,
        prefijo: 'INF',
        formato: '{PREFIJO}-{ANIO}-{SEQ:4}',
        reinicio: CorrelativoReinicio.ANUAL,
        numeroInicial: 1,
        autoAsignar: true,
        permitirManual: true,
        activo: true,
      },
      {
        id: 'serie-area',
        nombre: 'Informes Legal',
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumentalId: 'tipo-inf',
        areaId: 'area-leg',
        prefijo: 'INF',
        formato: '{PREFIJO}-{SIGLA}-{ANIO}-{SEQ:4}',
        reinicio: CorrelativoReinicio.ANUAL,
        numeroInicial: 1,
        autoAsignar: true,
        permitirManual: false,
        activo: true,
      },
    ]);
    correlativoContadorRepo.query.mockResolvedValueOnce([{ ultimo_numero: 7 }]);

    const resolved = await service.resolverCodigoParaCreacion({
      entidad: CorrelativoEntidad.DOCUMENTO,
      tipoDocumental: 'INFORME',
      area: 'Gerencia Legal',
    });

    expect(resolved.codigo).toBe(`INF-GLEG-${year}-0007`);
    expect(resolved.emitido?.serieId).toBe('serie-area');
    expect(correlativoContadorRepo.query).toHaveBeenCalledTimes(1);
  });

  it('bloquea código manual si la serie tiene permitirManual=false', async () => {
    tipoRepo.findOne.mockResolvedValueOnce({ id: 'tipo-res', codigo: 'RESOLUCION' });
    correlativoSerieRepo.find.mockResolvedValueOnce([
      {
        id: 'serie-res',
        nombre: 'Resoluciones Estrictas',
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumentalId: 'tipo-res',
        areaId: null,
        prefijo: 'RES',
        formato: '{PREFIJO}-{ANIO}-{SEQ:4}',
        reinicio: CorrelativoReinicio.ANUAL,
        numeroInicial: 1,
        autoAsignar: true,
        permitirManual: false,
        activo: true,
      },
    ]);

    await expect(
      service.resolverCodigoParaCreacion({
        entidad: CorrelativoEntidad.DOCUMENTO,
        codigoManual: 'MANUAL-99',
        tipoDocumental: 'RESOLUCION',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
