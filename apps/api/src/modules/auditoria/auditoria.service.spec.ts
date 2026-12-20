import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditoriaService } from './auditoria.service';
import type { AuditoriaLog } from './entities/auditoria-log.entity';

describe('AuditoriaService', () => {
  let service: AuditoriaService;
  let repo: {
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
      create: vi.fn((data: Partial<AuditoriaLog>) => data as AuditoriaLog),
      save: vi.fn((entity: AuditoriaLog) => Promise.resolve(entity)),
      find: vi.fn(() => Promise.resolve([])),
      createQueryBuilder: vi.fn(),
    };

    service = new AuditoriaService(repo as unknown as Repository<AuditoriaLog>);
  });

  it('registra un evento de auditoría correctamente', async () => {
    await service.registrar({
      usuario: 'admin.ende',
      accion: 'ACL_ACTUALIZADA',
      recursoTipo: 'ACL',
      recursoId: 'node-1',
      recursoNombre: '/Sites/legal',
      detalle: { isInheritanceEnabled: false },
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        usuario: 'admin.ende',
        accion: 'ACL_ACTUALIZADA',
        recursoTipo: 'ACL',
      }),
    );
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('no interrumpe el flujo si la escritura en BD falla', async () => {
    repo.save.mockRejectedValueOnce(new Error('table missing'));

    await expect(
      service.registrar({
        usuario: 'admin.ende',
        accion: 'DOCUMENTO_DESCARGADO',
        recursoTipo: 'DOCUMENTO',
      }),
    ).resolves.toBeUndefined();
  });

  it('exporta la bitácora en CSV con BOM UTF-8 y escape correcto', async () => {
    const qb = {
      orderBy: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValueOnce([
        {
          id: '1',
          usuario: 'admin.ende',
          accion: 'ACL_ACTUALIZADA',
          recursoTipo: 'ACL',
          recursoId: 'node-1',
          recursoNombre: 'Carpeta "Reservada", Legal',
          detalle: { inherited: false },
          createdAt: new Date('2026-12-20T12:00:00.000Z'),
        },
      ]),
    };
    repo.createQueryBuilder.mockReturnValueOnce(qb);

    const csv = await service.exportCsv({});
    expect(csv.startsWith('\uFEFFFecha,Usuario,Accion')).toBe(true);
    expect(csv).toContain('"Carpeta ""Reservada"", Legal"');
  });
});
