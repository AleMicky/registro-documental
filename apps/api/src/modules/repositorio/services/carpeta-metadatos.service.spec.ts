import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuditoriaService } from '../../auditoria';
import type { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { CarpetaMetadatosConfig } from '../entities/carpeta-metadatos-config.entity';
import { CarpetaMetadatosService } from './carpeta-metadatos.service';

const actor = { sub: 'u-1', username: 'admin.test' };

function createHarness() {
  const configRepo = {
    findOne: vi.fn(),
    find: vi.fn(),
    create: vi.fn((data: Record<string, unknown>) => ({
      id: 'cfg-1',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
      ...data,
    })),
    save: vi.fn((entity: Record<string, unknown>) => Promise.resolve(entity)),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
  };

  const alfrescoService = {
    getNode: vi.fn(),
    updateNode: vi.fn(),
  };

  const parametrosService = {
    getValor: vi.fn().mockResolvedValue('ende:fichaExpediente'),
  };

  const auditoriaService = {
    registrar: vi.fn().mockResolvedValue(undefined),
  };

  const service = new CarpetaMetadatosService(
    configRepo as unknown as Repository<CarpetaMetadatosConfig>,
    alfrescoService as unknown as AlfrescoService,
    parametrosService as unknown as ParametrosRepositorioService,
    auditoriaService as unknown as AuditoriaService,
  );

  return {
    service,
    configRepo,
    alfrescoService,
    parametrosService,
    auditoriaService,
  };
}

describe('CarpetaMetadatosService', () => {
  it('resuelve configuración heredada desde carpeta ancestro cuando no hay directa', async () => {
    const { service, configRepo, alfrescoService } = createHarness();

    alfrescoService.getNode.mockResolvedValue({
      id: 'child-1',
      name: 'Ingenieria',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
      aspectNames: ['cm:titled'],
      properties: { 'cm:title': 'Ingeniería' },
      path: {
        name: '/Company Home/Sites/proyectos/documentLibrary/PRY-001',
        elements: [
          { id: 'root-1', name: 'Company Home' },
          { id: 'parent-1', name: 'PRY-001' },
        ],
      },
    });

    configRepo.findOne.mockResolvedValue(null);
    configRepo.find.mockResolvedValue([
      {
        id: 'cfg-parent',
        alfrescoNodeId: 'parent-1',
        alfrescoPath: '/Company Home/Sites/proyectos/documentLibrary/PRY-001',
        nombreCarpeta: 'PRY-001',
        heredarASubcarpetas: true,
        defaultTipoDocumental: 'MEM',
        defaultEspecialidadCodigo: 'CIV',
        defaultEtapaCodigo: 'ET04',
        defaultConfidencialidad: 'INTERNO',
        defaultEstado: 'BORRADOR',
        defaultResponsable: 'Jefatura Civil',
        defaultPalabrasClave: ['civil'],
        camposObligatorios: ['tipoDocumental', 'especialidadCodigo'],
        creadoPor: 'admin',
        actualizadoPor: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const detalle = await service.getDetalle('child-1');

    expect(detalle.alfresco.aspectoExpediente).toBe('ende:fichaExpediente');
    expect(detalle.config).toBeNull();
    expect(detalle.effectiveConfig?.defaultEspecialidadCodigo).toBe('CIV');
    expect(detalle.effectiveConfig?.inheritedFromNodeId).toBe('parent-1');
    expect(detalle.effectiveConfig?.inheritedFromName).toBe('PRY-001');
  });

  it('rechaza nodos que no son carpetas', async () => {
    const { service, alfrescoService } = createHarness();
    alfrescoService.getNode.mockResolvedValue({
      id: 'file-1',
      name: 'plano.pdf',
      nodeType: 'cm:content',
      isFolder: false,
      isFile: true,
    });

    await expect(service.getDetalle('file-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('actualiza propiedades y aspectos de la carpeta en Alfresco y registra auditoría', async () => {
    const { service, alfrescoService, auditoriaService } = createHarness();

    alfrescoService.getNode.mockResolvedValue({
      id: 'folder-1',
      name: 'PRY-001',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
      aspectNames: ['cm:titled'],
      properties: {},
      path: { name: '/Company Home/Sites/proyectos/documentLibrary' },
    });

    alfrescoService.updateNode.mockResolvedValue({
      id: 'folder-1',
      name: 'PRY-001',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
      aspectNames: ['cm:titled', 'ende:fichaExpediente'],
      properties: {
        'cm:title': 'Proyecto Hidroeléctrico',
        'ende:expCodigo': 'EC-PRY-001',
      },
      path: { name: '/Company Home/Sites/proyectos/documentLibrary' },
    });

    const result = await service.updateAlfrescoMetadatos(
      'folder-1',
      {
        title: 'Proyecto Hidroeléctrico',
        aspectNames: ['ende:fichaExpediente'],
        properties: { 'ende:expCodigo': 'EC-PRY-001' },
      },
      actor,
    );

    expect(alfrescoService.updateNode).toHaveBeenCalledWith('folder-1', {
      title: 'Proyecto Hidroeléctrico',
      description: undefined,
      aspectNames: ['cm:titled', 'ende:fichaExpediente'],
      properties: { 'ende:expCodigo': 'EC-PRY-001' },
    });
    expect(result.properties['ende:expCodigo']).toBe('EC-PRY-001');
    expect(auditoriaService.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'CARPETA_METADATOS_ALFRESCO_ACTUALIZADOS',
        recursoId: 'folder-1',
      }),
    );
  });

  it('crea configuración de metadatos por defecto con auditoría', async () => {
    const { service, configRepo, alfrescoService, auditoriaService } =
      createHarness();

    alfrescoService.getNode.mockResolvedValue({
      id: 'folder-2',
      name: 'Contratos',
      nodeType: 'cm:folder',
      isFolder: true,
      isFile: false,
      path: { name: '/Company Home/Sites/legal/documentLibrary' },
    });
    configRepo.findOne.mockResolvedValue(null);

    const saved = await service.upsertConfig(
      'folder-2',
      {
        heredarASubcarpetas: true,
        defaultTipoDocumental: 'CTR',
        defaultConfidencialidad: 'CONFIDENCIAL',
        defaultPalabrasClave: ['contrato', 'licitacion', 'contrato'],
        camposObligatorios: ['tipoDocumental', 'fechaDocumento'],
      },
      actor,
    );

    expect(saved.defaultTipoDocumental).toBe('CTR');
    expect(saved.defaultPalabrasClave).toEqual(['contrato', 'licitacion']);
    expect(saved.camposObligatorios).toEqual([
      'tipoDocumental',
      'fechaDocumento',
    ]);
    expect(saved.creadoPor).toBe('admin.test');
    expect(auditoriaService.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'CARPETA_METADATOS_CONFIG_ACTUALIZADA',
        recursoId: 'folder-2',
      }),
    );
  });
});
