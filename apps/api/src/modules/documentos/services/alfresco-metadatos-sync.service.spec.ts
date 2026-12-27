import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { Documento } from '../entities/documento.entity';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';

describe('AlfrescoMetadatosSyncService', () => {
  it('sincroniza aspecto parametrizado y los 18 metadatos hacia Alfresco', async () => {
    const alfresco = {
      getNode: vi.fn().mockResolvedValue({ aspectNames: ['cm:titled'] }),
      updateNode: vi.fn().mockResolvedValue({}),
    };
    const parametros = {
      getValor: vi.fn().mockResolvedValue('ende:fichaDocumental'),
    };
    const service = new AlfrescoMetadatosSyncService(
      alfresco as unknown as AlfrescoService,
      parametros as unknown as ParametrosRepositorioService,
    );

    const doc = {
      id: 'doc-1',
      alfrescoNodeId: 'node-1',
      expedienteId: 'exp-1',
      codigo: 'EC-PRY-001-ET04-CIV-MEM-001-RV00',
      codigoBase: 'EC-PRY-001-ET04-CIV-MEM-001',
      revision: 'RV00',
      tipoDocumental: 'MEM',
      especialidadCodigo: 'CIV',
      etapaCodigo: 'ET04',
      confidencialidad: 'INTERNO',
      estado: 'BORRADOR',
      responsable: 'GPP',
      elaboro: 'Juan Pérez',
      reviso: ['María López'],
      palabrasClave: ['Caudal', 'Central Corani'],
      proyectosRelacionados: ['PRY-002'],
      creadoPor: 'admin',
    } as unknown as Documento;

    await service.syncDocumentoFicha(doc, {
      codigo: 'PRY-001',
      titulo: 'Ampliación Corani',
    });

    expect(parametros.getValor).toHaveBeenCalledWith(
      'ALFRESCO_ASPECT_DOCUMENTO',
      'ende:fichaDocumental',
    );
    expect(alfresco.updateNode).toHaveBeenCalledWith('node-1', {
      aspectNames: ['cm:titled', 'ende:fichaDocumental'],
      properties: expect.objectContaining({
        'ende:codigo': 'EC-PRY-001-ET04-CIV-MEM-001-RV00',
        'ende:especialidad': 'CIV',
        'ende:etapa': 'ET04',
        'ende:confidencialidad': 'INTERNO',
        'ende:estado': 'BORRADOR',
        'ende:codigoProyecto': 'PRY-001',
        'ende:palabrasClave': ['Caudal', 'Central Corani'],
        'ende:aprobo': null,
      }),
    });
  });

  it('marca el documento si Alfresco rechaza la ficha y lo libera al reintentar', async () => {
    const alfresco = {
      getNode: vi.fn().mockResolvedValue({ aspectNames: [] }),
      updateNode: vi
        .fn()
        .mockRejectedValueOnce(new Error('rechazado'))
        .mockResolvedValue({}),
    };
    const repo = { update: vi.fn() };
    const service = new AlfrescoMetadatosSyncService(
      alfresco as unknown as AlfrescoService,
      undefined,
      undefined,
      repo as unknown as Repository<Documento>,
    );
    const doc = { id: 'doc-1', alfrescoNodeId: 'node-1' } as Documento;

    await expect(service.syncDocumentoFicha(doc)).resolves.toBe(false);
    expect(repo.update).toHaveBeenLastCalledWith('doc-1', {
      alfrescoSyncPendiente: true,
    });

    await expect(service.syncDocumentoFicha(doc)).resolves.toBe(true);
    expect(repo.update).toHaveBeenLastCalledWith('doc-1', {
      alfrescoSyncPendiente: false,
    });
  });
});
