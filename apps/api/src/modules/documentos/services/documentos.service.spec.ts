import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AlfrescoService,
  UploadedFilePayload,
} from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { CatalogosService } from '../../catalogos';
import type { ExpedientesService } from '../../expedientes';
import { Documento, DocumentoEstado } from '../entities/documento.entity';
import { DocumentosAccessService } from './documentos-access.service';
import { DocumentosService } from './documentos.service';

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
  let accessService: DocumentosAccessService;
  let repo: {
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
    checkUserFolderPermissions: ReturnType<typeof vi.fn>;
    assertUserNodePermission: ReturnType<typeof vi.fn>;
    uploadDocument: ReturnType<typeof vi.fn>;
    updateNode: ReturnType<typeof vi.fn>;
    deleteNode: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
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
      checkUserFolderPermissions: vi.fn(),
      assertUserNodePermission: vi.fn(() => Promise.resolve({})),
      uploadDocument: vi.fn(),
      updateNode: vi.fn(() => Promise.resolve({})),
      deleteNode: vi.fn(),
    };

    accessService = new DocumentosAccessService(
      repo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
    );

    service = new DocumentosService(
      repo as unknown as Repository<Documento>,
      expedientesService as unknown as ExpedientesService,
      alfrescoService as unknown as AlfrescoService,
      accessService,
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
        {
          ...mockUser,
          username: 'operador.normal',
          roles: ['registro_operador'],
        },
      ),
    ).rejects.toThrow(ForbiddenException);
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
      accessService,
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

    expect(
      mockCatalogosService.validarYNormalizarMetadatos,
    ).toHaveBeenCalledWith('CONTRATO', {
      gestion: '2026',
      numero_contrato: 'CON-001/2026',
    });
    expect(created.codigo).toBe('CON-2026-0001');
    expect(created.metadatos).toEqual({
      gestion: 2026,
      numero_contrato: 'CON-001/2026',
    });
  });
});
