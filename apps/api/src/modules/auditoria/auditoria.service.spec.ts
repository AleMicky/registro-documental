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
  };

  beforeEach(() => {
    repo = {
      create: vi.fn((data: Partial<AuditoriaLog>) => data as AuditoriaLog),
      save: vi.fn((entity: AuditoriaLog) => Promise.resolve(entity)),
      find: vi.fn(() => Promise.resolve([])),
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
});
