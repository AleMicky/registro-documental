import { BadRequestException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatCorrelativoContador } from '../entities/cat-correlativo-contador.entity';
import {
  CorrelativoEntidad,
  CorrelativoReinicio,
  type CatCorrelativoSerie,
} from '../entities/cat-correlativo-serie.entity';
import type { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';
import { CorrelativosService } from './correlativos.service';

describe('CorrelativosService', () => {
  let service: CorrelativosService;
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
  let tipoRepo: {
    findOne: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    correlativoSerieRepo = {
      find: vi.fn(() => Promise.resolve([])),
      findOne: vi.fn(),
      create: vi.fn(
        (d: Partial<CatCorrelativoSerie>) => d as CatCorrelativoSerie,
      ),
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
    tipoRepo = {
      findOne: vi.fn(),
    };

    service = new CorrelativosService(
      correlativoSerieRepo as unknown as Repository<CatCorrelativoSerie>,
      correlativoContadorRepo as unknown as Repository<CatCorrelativoContador>,
      tipoRepo as unknown as Repository<CatTipoDocumental>,
    );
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

  it('resuelve prioridad (Tipo específico > Global) y emite correlativo atómico', async () => {
    const year = new Date().getFullYear();
    tipoRepo.findOne.mockResolvedValueOnce({
      id: 'tipo-inf',
      codigo: 'INFORME',
    });
    correlativoSerieRepo.find.mockResolvedValueOnce([
      {
        id: 'serie-global',
        nombre: 'Documentos General',
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumentalId: null,
        prefijo: 'DOC',
        formato: '{PREFIJO}-{ANIO}-{SEQ:4}',
        reinicio: CorrelativoReinicio.ANUAL,
        numeroInicial: 1,
        autoAsignar: true,
        permitirManual: true,
        activo: true,
      },
      {
        id: 'serie-inf',
        nombre: 'Informes Institucionales',
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumentalId: 'tipo-inf',
        prefijo: 'INF',
        formato: '{PREFIJO}-{ANIO}-{SEQ:4}',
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
    });

    expect(resolved.codigo).toBe(`INF-${year}-0007`);
    expect(resolved.emitido?.serieId).toBe('serie-inf');
    expect(correlativoContadorRepo.query).toHaveBeenCalledTimes(1);
  });

  it('bloquea código manual si la serie tiene permitirManual=false', async () => {
    tipoRepo.findOne.mockResolvedValueOnce({
      id: 'tipo-res',
      codigo: 'RESOLUCION',
    });
    correlativoSerieRepo.find.mockResolvedValueOnce([
      {
        id: 'serie-res',
        nombre: 'Resoluciones Estrictas',
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumentalId: 'tipo-res',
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
