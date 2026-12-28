import type { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import type { NivelesConfidencialidadService } from '../../catalogos/services/niveles-confidencialidad.service';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { ExpedientesService } from '../../expedientes';
import {
  Documento,
  DocumentoConfidencialidad,
} from '../entities/documento.entity';
import { DocumentosAccessService } from './documentos-access.service';
import { DocumentosOperacionesService } from './documentos-operaciones.service';

const mockUser: AuthenticatedUser = {
  sub: 'user-1',
  username: 'alejandro.mamani',
  email: 'alejandro.mamani@ende.bo',
  name: 'Alejandro Mamani',
  roles: ['registro_admin'],
};

const nivelesMock = {
  list: () =>
    Promise.resolve([
      { codigo: 'RESERVADA', requiereAutorizacionEspecial: true },
      { codigo: 'RESTRINGIDO', requiereAutorizacionEspecial: true },
    ]),
} as unknown as NivelesConfidencialidadService;

describe('DocumentosOperacionesService', () => {
  let service: DocumentosOperacionesService;
  let repo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let expedientesService: {
    findOne: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    isAppAdmin: ReturnType<typeof vi.fn>;
    listChildren: ReturnType<typeof vi.fn>;
    getNode: ReturnType<typeof vi.fn>;
    moveNode: ReturnType<typeof vi.fn>;
    assertUserNodePermission: ReturnType<typeof vi.fn>;
    extractSiteIdFromPath: ReturnType<typeof vi.fn>;
    buildShareDocumentUrl: ReturnType<typeof vi.fn>;
    updateNode: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((data: Partial<Documento>) => data as Documento),
      save: vi.fn((entity: Documento) =>
        Promise.resolve(Object.assign({ id: 'doc-uuid-1' }, entity)),
      ),
    };

    expedientesService = {
      findOne: vi.fn(),
    };

    alfrescoService = {
      isAppAdmin: vi.fn(() => true),
      listChildren: vi.fn(),
      getNode: vi.fn(),
      moveNode: vi.fn(),
      assertUserNodePermission: vi.fn(() => Promise.resolve({})),
      extractSiteIdFromPath: vi.fn(() => 'legal'),
      buildShareDocumentUrl: vi.fn(
        (nodeId: string, siteId?: string | null) =>
          `http://localhost:8080/share/page/site/${siteId ?? 'default'}/document-details?nodeRef=workspace://SpacesStore/${nodeId}`,
      ),
      updateNode: vi.fn(() => Promise.resolve({})),
    };

    const accessService = new DocumentosAccessService(
      repo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
      nivelesMock,
    );

    service = new DocumentosOperacionesService(
      repo as unknown as Repository<Documento>,
      expedientesService as unknown as ExpedientesService,
      alfrescoService as unknown as AlfrescoService,
      accessService,
      undefined,
      undefined,
      {
        resolverEstadoNuevo: () => Promise.resolve('BORRADOR'), codigosRetirados: () => Promise.resolve(['ARCHIVADO', 'ANULADO']),
      } as unknown as EstadosDocumentalesService,
    );
  });

  it('combina archivos de una carpeta de Alfresco con su ficha y marca los demás como Sin ficha', async () => {
    alfrescoService.listChildren.mockResolvedValueOnce({
      items: [
        {
          id: 'node-con-ficha',
          name: 'resolucion.pdf',
          nodeType: 'cm:content',
          isFolder: false,
          isFile: true,
          content: { mimeType: 'application/pdf', sizeInBytes: 2048 },
          path: { name: '/Company Home/Sites/legal/documentLibrary' },
          properties: { 'cm:versionLabel': '1.0' },
        },
        {
          id: 'node-sin-ficha',
          name: 'borrador-externo.docx',
          nodeType: 'cm:content',
          isFolder: false,
          isFile: true,
          content: {
            mimeType:
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            sizeInBytes: 5120,
          },
          path: { name: '/Company Home/Sites/legal/documentLibrary' },
          properties: { 'cm:versionLabel': '1.0' },
        },
      ],
      pagination: {
        count: 2,
        hasMoreItems: false,
        skipCount: 0,
        maxItems: 200,
      },
    });

    repo.find.mockResolvedValueOnce([
      {
        id: 'doc-uuid-1',
        titulo: 'Resolución 045/2026',
        tipoDocumental: 'RESOLUCION',
        confidencialidad: DocumentoConfidencialidad.CONFIDENCIAL,
        estado: 'ACTIVO',
        creadoPor: 'alejandro.mamani',
        nombreArchivo: 'resolucion.pdf',
        mimeType: 'application/pdf',
        tamanoBytes: 2048,
        alfrescoNodeId: 'node-con-ficha',
        alfrescoPath:
          '/Company Home/Sites/legal/documentLibrary/resolucion.pdf',
        versionLabel: '1.0',
      } as Documento,
    ]);

    const result = await service.listByFolder('doclib-1', 'legal');

    expect(result.total).toBe(2);
    expect(result.items[0].hasFicha).toBe(true);
    expect(result.items[0].documento?.tipoDocumental).toBe('RESOLUCION');
    expect(result.items[0].documento?.confidencialidad).toBe(
      DocumentoConfidencialidad.CONFIDENCIAL,
    );
    expect(result.items[0].shareUrl).toContain('node-con-ficha');

    expect(result.items[1].hasFicha).toBe(false);
    expect(result.items[1].documento).toBeNull();
    expect(result.items[1].nombreArchivo).toBe('borrador-externo.docx');
    expect(result.items[1].shareUrl).toContain('node-sin-ficha');
  });

  it('cataloga un archivo existente en Alfresco creando su ficha en PostgreSQL', async () => {
    repo.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    alfrescoService.getNode.mockResolvedValueOnce({
      id: 'alf-existing-1',
      name: 'acta-directorio.pdf',
      nodeType: 'cm:content',
      isFolder: false,
      isFile: true,
      content: { mimeType: 'application/pdf', sizeInBytes: 10240 },
      path: { name: '/Company Home/Sites/legal/documentLibrary' },
      properties: { 'cm:versionLabel': '1.2' },
    });

    const created = await service.catalogar(
      {
        alfrescoNodeId: 'alf-existing-1',
        titulo: 'Acta de Directorio 05/2026',
        codigo: 'ACT-2026-005',
        confidencialidad: DocumentoConfidencialidad.CONFIDENCIAL,
        etapaCodigo: 'et04',
        fechaDocumento: '2026-05-10',
        elaboro: 'Juan Pérez',
        reviso: ['María López'],
        palabrasClave: ['acta'],
        metadatosExtra: { gestion: '2026' },
      },
      mockUser,
    );

    expect(created).toMatchObject({
      etapaCodigo: 'ET04',
      fechaDocumento: '2026-05-10',
      elaboro: 'Juan Pérez',
      reviso: ['María López'],
      palabrasClave: ['acta'],
      metadatosExtra: { gestion: '2026' },
      responsable: mockUser.username,
      formatoExtension: 'PDF',
    });

    expect(created.alfrescoNodeId).toBe('alf-existing-1');
    expect(created.versionLabel).toBe('1.2');
    expect(created.estado).toBe('BORRADOR');
    expect(created.confidencialidad).toBe(
      DocumentoConfidencialidad.CONFIDENCIAL,
    );
  });

  it('no cataloga si no se puede asignar un código', async () => {
    repo.findOne.mockResolvedValueOnce(null);
    alfrescoService.getNode.mockResolvedValueOnce({
      id: 'alf-sin-codigo',
      name: 'sin-datos.pdf',
      isFolder: false,
      properties: {},
    });

    await expect(
      service.catalogar(
        { alfrescoNodeId: 'alf-sin-codigo', titulo: 'Sin datos' },
        mockUser,
      ),
    ).rejects.toThrow('El código es obligatorio');
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('mueve un documento a otro expediente en Alfresco y actualiza su ficha', async () => {
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-uuid-1',
      titulo: 'Contrato',
      nombreArchivo: 'contrato.pdf',
      alfrescoNodeId: 'alf-doc-1',
      alfrescoPath: '/Company Home/Documentos/2026/contrato.pdf',
      expedienteId: null,
      estado: 'ACTIVO',
      creadoPor: 'alejandro.mamani',
    } as Documento);

    expedientesService.findOne.mockResolvedValueOnce({
      id: 'exp-destino',
      estado: 'EN_TRAMITE',
      alfrescoFolderId: 'alf-folder-destino',
    });

    alfrescoService.moveNode.mockResolvedValueOnce({
      id: 'alf-doc-1',
      name: 'contrato.pdf',
      path: { name: '/Company Home/Expedientes/2026/EXP-DESTINO' },
    });

    const moved = await service.mover(
      'doc-uuid-1',
      { expedienteId: 'exp-destino' },
      mockUser,
    );

    expect(alfrescoService.moveNode).toHaveBeenCalledWith(
      'alf-doc-1',
      'alf-folder-destino',
    );
    expect(moved.expedienteId).toBe('exp-destino');
    expect(moved.alfrescoPath).toBe(
      '/Company Home/Expedientes/2026/EXP-DESTINO/contrato.pdf',
    );
  });
});
