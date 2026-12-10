import { ConflictException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AlfrescoService,
  UploadedFilePayload,
} from '../../integrations/alfresco';
import type { AuthenticatedUser } from '../auth';
import type { ExpedientesService } from '../expedientes';
import { DocumentosService } from './documentos.service';
import { Documento, DocumentoEstado } from './entities/documento.entity';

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
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let expedientesService: {
    findOne: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    uploadDocument: ReturnType<typeof vi.fn>;
    downloadContent: ReturnType<typeof vi.fn>;
    updateNode: ReturnType<typeof vi.fn>;
    updateContent: ReturnType<typeof vi.fn>;
    listVersions: ReturnType<typeof vi.fn>;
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
      uploadDocument: vi.fn(),
      downloadContent: vi.fn(),
      updateNode: vi.fn(),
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
});
