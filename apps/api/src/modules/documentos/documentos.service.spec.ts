import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AlfrescoService,
  UploadedFilePayload,
} from '../../integrations/alfresco';
import type { AuthenticatedUser } from '../auth';
import type { CatalogosService } from '../catalogos';
import type { ExpedientesService } from '../expedientes';
import { DocumentosService } from './documentos.service';
import {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
} from './entities/documento.entity';

const mockUser: AuthenticatedUser = {
  sub: 'user-1',
  username: 'alejandro.mamani',
  email: 'alejandro.mamani@ende.bo',
  name: 'Alejandro Mamani',
  roles: ['admin'],
};

const mockFile: UploadedFilePayload = {
  originalname: 'resolucion.pdf',
  mimetype: 'application/pdf',
  size: 2048,
  buffer: Buffer.from('%PDF-1.4 test'),
};

describe('DocumentosService', () => {
  let service: DocumentosService;
  let repo: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let expedientesService: {
    findOne: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    isAppAdmin: ReturnType<typeof vi.fn>;
    listUserSites: ReturnType<typeof vi.fn>;
    listChildren: ReturnType<typeof vi.fn>;
    getNode: ReturnType<typeof vi.fn>;
    moveNode: ReturnType<typeof vi.fn>;
    searchNodes: ReturnType<typeof vi.fn>;
    checkUserFolderPermissions: ReturnType<typeof vi.fn>;
    assertUserNodePermission: ReturnType<typeof vi.fn>;
    extractSiteIdFromPath: ReturnType<typeof vi.fn>;
    buildShareDocumentUrl: ReturnType<typeof vi.fn>;
    uploadDocument: ReturnType<typeof vi.fn>;
    downloadContent: ReturnType<typeof vi.fn>;
    updateNode: ReturnType<typeof vi.fn>;
    updateContent: ReturnType<typeof vi.fn>;
    listVersions: ReturnType<typeof vi.fn>;
    deleteNode: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn((data: Partial<Documento>) => data as Documento),
      save: vi.fn((entity: Documento) =>
        Promise.resolve(Object.assign({ id: 'doc-uuid-1' }, entity)),
      ),
      remove: vi.fn(),
    };

    expedientesService = {
      findOne: vi.fn(),
    };

    alfrescoService = {
      isAppAdmin: vi.fn(() => true),
      listUserSites: vi.fn(() => Promise.resolve([])),
      listChildren: vi.fn(),
      getNode: vi.fn(),
      moveNode: vi.fn(),
      searchNodes: vi.fn(),
      checkUserFolderPermissions: vi.fn(),
      assertUserNodePermission: vi.fn(() => Promise.resolve({})),
      extractSiteIdFromPath: vi.fn(() => 'legal'),
      buildShareDocumentUrl: vi.fn(
        (nodeId: string, siteId?: string | null) =>
          `http://localhost:8080/share/page/site/${siteId ?? 'default'}/document-details?nodeRef=workspace://SpacesStore/${nodeId}`,
      ),
      uploadDocument: vi.fn(),
      downloadContent: vi.fn(),
      updateNode: vi.fn(() => Promise.resolve({})),
      updateContent: vi.fn(),
      listVersions: vi.fn(),
      deleteNode: vi.fn(),
    };

    service = new DocumentosService(
      repo as unknown as Repository<Documento>,
      expedientesService as unknown as ExpedientesService,
      alfrescoService as unknown as AlfrescoService,
    );
  });

  it('sube el archivo a la carpeta Alfresco del expediente y registra el documento', async () => {
    repo.findOne.mockResolvedValueOnce(null);
    expedientesService.findOne.mockResolvedValueOnce({
      id: 'exp-uuid-1',
      alfrescoFolderId: 'alf-folder-exp-1',
    });
    alfrescoService.uploadDocument.mockResolvedValueOnce({
      id: 'alf-doc-1',
      name: 'resolucion.pdf',
      nodeType: 'cm:content',
      isFolder: false,
      isFile: true,
      content: { mimeType: 'application/pdf', sizeInBytes: 2048 },
      path: { name: '/Company Home/Expedientes/2026/EXP-001' },
      properties: { 'cm:versionLabel': '1.0' },
    });

    const result = await service.create(
      mockFile,
      {
        expedienteId: 'exp-uuid-1',
        codigo: 'RES-2026-045',
        titulo: 'Resolución 045/2026',
        tipoDocumental: 'RESOLUCION',
      },
      mockUser,
    );

    expect(alfrescoService.uploadDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        parentId: 'alf-folder-exp-1',
        originalName: 'resolucion.pdf',
        title: 'Resolución 045/2026',
      }),
    );
    expect(result.alfrescoNodeId).toBe('alf-doc-1');
    expect(result.versionLabel).toBe('1.0');
    expect(result.estado).toBe(DocumentoEstado.ACTIVO);
    expect(result.tamanoBytes).toBe(2048);
  });

  it('lanza ConflictException si ya existe un documento con el mismo código', async () => {
    repo.findOne.mockResolvedValueOnce({ id: 'doc-1', codigo: 'RES-2026-045' });

    await expect(
      service.create(
        mockFile,
        { codigo: 'RES-2026-045', titulo: 'Duplicado' },
        mockUser,
      ),
    ).rejects.toThrow(ConflictException);

    expect(alfrescoService.uploadDocument).not.toHaveBeenCalled();
  });

  it('revierte el nodo en Alfresco si falla el guardado en PostgreSQL', async () => {
    alfrescoService.uploadDocument.mockResolvedValueOnce({
      id: 'alf-doc-orphan',
      name: 'resolucion.pdf',
      nodeType: 'cm:content',
      isFolder: false,
      isFile: true,
    });
    repo.save.mockRejectedValueOnce(new Error('DB failure'));
    alfrescoService.deleteNode.mockResolvedValueOnce(undefined);

    await expect(
      service.create(mockFile, { titulo: 'Documento con error' }, mockUser),
    ).rejects.toThrow('DB failure');

    expect(alfrescoService.deleteNode).toHaveBeenCalledWith(
      'alf-doc-orphan',
      true,
    );
  });

  it('sube una nueva versión en Alfresco y actualiza versionLabel y tamaño en BD', async () => {
    const existing = {
      id: 'doc-uuid-1',
      nombreArchivo: 'resolucion.pdf',
      mimeType: 'application/pdf',
      tamanoBytes: 2048,
      alfrescoNodeId: 'alf-doc-1',
      versionLabel: '1.0',
    } as Documento;

    repo.findOne.mockResolvedValueOnce(existing);
    alfrescoService.updateContent.mockResolvedValueOnce({
      id: 'alf-doc-1',
      name: 'resolucion-v2.pdf',
      content: { mimeType: 'application/pdf', sizeInBytes: 4096 },
      properties: { 'cm:versionLabel': '2.0' },
      path: { name: '/Company Home/Documentos/2026' },
    });

    const updated = await service.uploadNewVersion(
      'doc-uuid-1',
      { ...mockFile, size: 4096 },
      { majorVersion: true, comment: 'Versión firmada', nombreArchivo: 'resolucion-v2.pdf' },
      mockUser,
    );

    expect(alfrescoService.updateContent).toHaveBeenCalledWith(
      'alf-doc-1',
      mockFile.buffer,
      {
        mimeType: 'application/pdf',
        majorVersion: true,
        comment: 'Versión firmada',
        name: 'resolucion-v2.pdf',
      },
    );
    expect(updated.versionLabel).toBe('2.0');
    expect(updated.tamanoBytes).toBe(4096);
    expect(updated.nombreArchivo).toBe('resolucion-v2.pdf');
  });

  it('rechaza la carga en parentFolderId si la cuenta no tiene permisos en Alfresco', async () => {
    alfrescoService.checkUserFolderPermissions.mockResolvedValueOnce({
      folderId: 'folder-readonly',
      folderName: 'Solo lectura',
      folderPath: '/Company Home/Sites/legal/documentLibrary/Solo lectura',
      siteId: 'legal',
      siteRole: 'SiteConsumer',
      username: 'alejandro.mamani',
      canUpload: false,
      reason: 'Tu rol en el sitio (SiteConsumer) solo permite lectura.',
    });

    await expect(
      service.create(
        mockFile,
        {
          titulo: 'Documento restringido',
          parentFolderId: 'folder-readonly',
        },
        mockUser,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(alfrescoService.uploadDocument).not.toHaveBeenCalled();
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
        area: 'Gerencia Legal',
        tipoDocumental: 'RESOLUCION',
        confidencialidad: DocumentoConfidencialidad.CONFIDENCIAL,
        estado: DocumentoEstado.ACTIVO,
        creadoPor: 'alejandro.mamani',
        nombreArchivo: 'resolucion.pdf',
        mimeType: 'application/pdf',
        tamanoBytes: 2048,
        alfrescoNodeId: 'node-con-ficha',
        alfrescoPath: '/Company Home/Sites/legal/documentLibrary/resolucion.pdf',
        versionLabel: '1.0',
      } as Documento,
    ]);

    const result = await service.listByFolder('doclib-1', 'legal');

    expect(result.total).toBe(2);
    expect(result.items[0].hasFicha).toBe(true);
    expect(result.items[0].documento?.area).toBe('Gerencia Legal');
    expect(result.items[0].documento?.confidencialidad).toBe(
      DocumentoConfidencialidad.CONFIDENCIAL,
    );
    expect(result.items[0].shareUrl).toContain('node-con-ficha');

    expect(result.items[1].hasFicha).toBe(false);
    expect(result.items[1].documento).toBeNull();
    expect(result.items[1].nombreArchivo).toBe('borrador-externo.docx');
    expect(result.items[1].shareUrl).toContain('node-sin-ficha');
  });

  it('bloquea la descarga o visualización si el usuario no tiene permiso de lectura en Alfresco', async () => {
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-uuid-privado',
      alfrescoNodeId: 'alf-node-privado',
      creadoPor: 'otro.usuario',
    } as Documento);
    alfrescoService.assertUserNodePermission.mockRejectedValueOnce(
      new ForbiddenException('Sin permisos de lectura'),
    );

    await expect(
      service.download('doc-uuid-privado', true, {
        ...mockUser,
        username: 'consulta.sin.acceso',
        roles: ['registro_consulta'],
      }),
    ).rejects.toThrow(ForbiddenException);

    expect(alfrescoService.downloadContent).not.toHaveBeenCalled();
  });

  it('bloquea la consulta de documentos RESERVADA a usuarios sin rol autorizado', async () => {
    alfrescoService.isAppAdmin.mockReturnValueOnce(false);
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-reservado',
      alfrescoNodeId: 'alf-res-1',
      confidencialidad: DocumentoConfidencialidad.RESERVADA,
      creadoPor: 'gerente.general',
    } as Documento);

    await expect(
      service.findOne('doc-reservado', {
        ...mockUser,
        username: 'operador.normal',
        roles: ['registro_operador'],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('bloquea la carga de documentos en un expediente CERRADO para no administradores', async () => {
    alfrescoService.isAppAdmin.mockReturnValueOnce(false);
    expedientesService.findOne.mockResolvedValueOnce({
      id: 'exp-cerrado',
      estado: 'CERRADO',
      alfrescoFolderId: 'alf-folder-cerrado',
    });

    await expect(
      service.create(
        mockFile,
        { titulo: 'Intento en cerrado', expedienteId: 'exp-cerrado' },
        { ...mockUser, username: 'operador.normal', roles: ['registro_operador'] },
      ),
    ).rejects.toThrow(ForbiddenException);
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
        area: 'Gerencia Legal',
        confidencialidad: DocumentoConfidencialidad.CONFIDENCIAL,
      },
      mockUser,
    );

    expect(created.alfrescoNodeId).toBe('alf-existing-1');
    expect(created.versionLabel).toBe('1.2');
    expect(created.area).toBe('Gerencia Legal');
  });

  it('mueve un documento a otro expediente en Alfresco y actualiza su ficha', async () => {
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-uuid-1',
      titulo: 'Contrato',
      nombreArchivo: 'contrato.pdf',
      alfrescoNodeId: 'alf-doc-1',
      alfrescoPath: '/Company Home/Documentos/2026/contrato.pdf',
      expedienteId: null,
      estado: DocumentoEstado.ACTIVO,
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

  it('valida y persiste metadatos dinámicos al registrar un documento', async () => {
    const mockCatalogosService = {
      validarYNormalizarMetadatos: vi.fn().mockResolvedValueOnce({
        gestion: 2026,
        numero_contrato: 'CON-001/2026',
      }),
      resolverCodigoParaCreacion: vi.fn().mockResolvedValueOnce({
        codigo: 'CON-2026-0001',
        emitido: {
          serieId: 'serie-con',
          serieNombre: 'Correlativo Contrato',
          codigo: 'CON-2026-0001',
          numero: 1,
          periodo: 2026,
        },
      }),
    };

    const serviceWithCatalogos = new DocumentosService(
      repo as unknown as Repository<Documento>,
      expedientesService as unknown as ExpedientesService,
      alfrescoService as unknown as AlfrescoService,
      undefined,
      undefined,
      mockCatalogosService as unknown as CatalogosService,
    );

    repo.findOne.mockResolvedValueOnce(null);
    alfrescoService.uploadDocument.mockResolvedValueOnce({
      id: 'alf-doc-meta-1',
      name: 'contrato.pdf',
      nodeType: 'cm:content',
      isFolder: false,
      isFile: true,
      content: { mimeType: 'application/pdf', sizeInBytes: 1024 },
      path: { name: '/Company Home/Documentos/2026' },
      properties: { 'cm:versionLabel': '1.0' },
    });

    const created = await serviceWithCatalogos.create(
      mockFile,
      {
        titulo: 'Contrato de servicios',
        tipoDocumental: 'CONTRATO',
        metadatos: { gestion: '2026', numero_contrato: 'CON-001/2026' },
      },
      mockUser,
    );

    expect(mockCatalogosService.validarYNormalizarMetadatos).toHaveBeenCalledWith(
      'CONTRATO',
      { gestion: '2026', numero_contrato: 'CON-001/2026' },
    );
    expect(created.codigo).toBe('CON-2026-0001');
    expect(created.metadatos).toEqual({
      gestion: 2026,
      numero_contrato: 'CON-001/2026',
    });
  });
});
