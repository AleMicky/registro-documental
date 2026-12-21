import { BadRequestException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MetadatoTipoDato,
  type CatMetadatoCampo,
} from '../entities/cat-metadato-campo.entity';
import type { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';
import { MetadatosService } from './metadatos.service';

describe('MetadatosService', () => {
  let service: MetadatosService;
  let metadatoCampoRepo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };
  let tipoRepo: {
    findOne: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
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
    tipoRepo = {
      findOne: vi.fn(),
    };

    service = new MetadatosService(
      metadatoCampoRepo as unknown as Repository<CatMetadatoCampo>,
      tipoRepo as unknown as Repository<CatTipoDocumental>,
    );
  });

  it('valida y normaliza metadatos dinámicos globales y específicos de tipo documental', async () => {
    tipoRepo.findOne.mockResolvedValueOnce({
      id: 'tipo-con',
      codigo: 'CONTRATO',
    });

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
    tipoRepo.findOne.mockResolvedValueOnce({
      id: 'tipo-con',
      codigo: 'CONTRATO',
    });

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
});
