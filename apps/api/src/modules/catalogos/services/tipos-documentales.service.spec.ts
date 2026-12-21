import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DocumentoEstado,
  type Documento,
} from '../../documentos/entities/documento.entity';
import {
  DisposicionFinal,
  type CatTipoDocumental,
} from '../entities/cat-tipo-documental.entity';
import { TiposDocumentalesService } from './tipos-documentales.service';

describe('TiposDocumentalesService', () => {
  let service: TiposDocumentalesService;
  let tipoRepo: {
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

  beforeEach(() => {
    tipoRepo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((d: Partial<CatTipoDocumental>) => d as CatTipoDocumental),
      save: vi.fn((e: CatTipoDocumental) =>
        Promise.resolve(Object.assign({ id: 'tipo-1' }, e)),
      ),
      remove: vi.fn(),
    };
    documentoRepo = {
      find: vi.fn(),
      createQueryBuilder: vi.fn(),
    };

    service = new TiposDocumentalesService(
      tipoRepo as unknown as Repository<CatTipoDocumental>,
      documentoRepo as unknown as Repository<Documento>,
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
});
