import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuditoriaService } from '../../auditoria';
import { Documento } from '../../documentos/entities/documento.entity';
import { SitioConfig } from '../entities';
import { SitioLimpiezaService } from './sitio-limpieza.service';

describe('SitioLimpiezaService', () => {
  it('borra los datos del sitio y conserva documentos movidos fuera de él', async () => {
    const manager = {
      delete: vi.fn(),
      query: vi.fn(),
      findOne: vi.fn().mockResolvedValue(null),
    };
    const dataSource = {
      getRepository: (entity: unknown) => ({
        find: vi.fn().mockResolvedValue(
          entity === Documento
            ? [
                { id: 'borrado', alfrescoNodeId: 'n1' },
                { id: 'movido', alfrescoNodeId: 'n2' },
              ]
            : [],
        ),
      }),
      transaction: (fn: (m: typeof manager) => Promise<void>) => fn(manager),
    };
    const alfresco = {
      getNode: vi.fn((nodeId: string) =>
        nodeId === 'n1'
          ? Promise.reject(new NotFoundException())
          : Promise.resolve({}),
      ),
    };
    const service = new SitioLimpiezaService(
      dataSource as unknown as DataSource,
      alfresco as unknown as AlfrescoService,
      { registrar: vi.fn() } as unknown as AuditoriaService,
    );

    await service.limpiar('obras', 'admin');

    const [, filtro] = manager.delete.mock.calls.find(
      ([entity]) => entity === Documento,
    ) as [unknown, { id: { value: string[] } }];
    expect(filtro.id.value).toEqual(['borrado']);
    expect(manager.delete).toHaveBeenCalledWith(SitioConfig, {
      siteId: 'obras',
    });
  });
});
