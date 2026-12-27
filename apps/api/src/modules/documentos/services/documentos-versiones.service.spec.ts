import type { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { CodificacionService } from './codificacion.service';
import type { NivelesConfidencialidadService } from '../../catalogos/services/niveles-confidencialidad.service';
import { ForbiddenException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AlfrescoService,
  UploadedFilePayload,
} from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { Documento } from '../entities/documento.entity';
import type { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import { DocumentosAccessService } from './documentos-access.service';
import { DocumentosVersionesService } from './documentos-versiones.service';

const mockUser: AuthenticatedUser = {
  sub: 'user-1',
  username: 'alejandro.mamani',
  email: 'alejandro.mamani@ende.bo',
  name: 'Alejandro Mamani',
  roles: ['registro_admin'],
};

const mockFile: UploadedFilePayload = {
  originalname: 'resolucion.pdf',
  mimetype: 'application/pdf',
  size: 2048,
  // Cualquier archivo real: `openAsBlob` necesita que exista.
  path: __filename,
};

const nivelesMock = {
  list: () =>
    Promise.resolve([
      { codigo: 'RESERVADA', requiereAutorizacionEspecial: true },
      { codigo: 'RESTRINGIDO', requiereAutorizacionEspecial: true },
    ]),
} as unknown as NivelesConfidencialidadService;

const parametrosMock = {
  getRequerido: (clave: string) =>
    Promise.resolve(clave === 'INSTITUCION_PREFIJO' ? 'EC' : 'RV'),
  getNumero: (_clave: string, fallback: number) => Promise.resolve(fallback),
  getFormatoRevision: () =>
    Promise.resolve({ prefijo: 'RV', digitos: 2, inicial: 'RV00' }),
} as unknown as ParametrosRepositorioService;

describe('DocumentosVersionesService', () => {
  let service: DocumentosVersionesService;
  let repo: {
    findOne: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let alfrescoService: {
    isAppAdmin: ReturnType<typeof vi.fn>;
    assertUserNodePermission: ReturnType<typeof vi.fn>;
    downloadContent: ReturnType<typeof vi.fn>;
    updateContent: ReturnType<typeof vi.fn>;
    listVersions: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
      findOne: vi.fn(),
      save: vi.fn((entity: Documento) =>
        Promise.resolve(Object.assign({ id: 'doc-uuid-1' }, entity)),
      ),
    };

    alfrescoService = {
      isAppAdmin: vi.fn(() => true),
      assertUserNodePermission: vi.fn(() => Promise.resolve({})),
      downloadContent: vi.fn(),
      updateContent: vi.fn(),
      listVersions: vi.fn(),
    };

    const accessService = new DocumentosAccessService(
      repo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
      nivelesMock,
    );

    service = new DocumentosVersionesService(
      repo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
      accessService,
      undefined,
      undefined,
      new CodificacionService(undefined, parametrosMock),
      parametrosMock,
      undefined,
      undefined,
      { resolverEstadoNuevo: () => Promise.resolve('BORRADOR'), codigosRetirados: () => Promise.resolve(['ARCHIVADO', 'ANULADO']) } as unknown as EstadosDocumentalesService,
    );
  });

  it('rechaza revisiones de un documento retirado si no es administrador', async () => {
    alfrescoService.isAppAdmin.mockReturnValue(false);
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-uuid-1',
      alfrescoNodeId: 'alf-doc-1',
      estado: 'ANULADO',
      creadoPor: mockUser.username,
    } as Documento);

    await expect(
      service.uploadNewVersion('doc-uuid-1', mockFile, {}, mockUser),
    ).rejects.toThrow(ForbiddenException);
    expect(alfrescoService.updateContent).not.toHaveBeenCalled();
  });

  it('no hereda la aprobación de la revisión anterior', async () => {
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-uuid-1',
      alfrescoNodeId: 'alf-doc-1',
      estado: 'VIGENTE',
      revision: 'RV00',
      aprobo: 'ana.gomez',
      fechaAprobacion: new Date(),
      evidenciaAprobacion: 'Acta 001',
    } as Documento);
    alfrescoService.updateContent.mockResolvedValueOnce({
      id: 'alf-doc-1',
      name: 'resolucion-v2.pdf',
      properties: { 'cm:versionLabel': '1.1' },
    });

    const result = await service.uploadNewVersion(
      'doc-uuid-1',
      mockFile,
      {},
      mockUser,
    );

    expect(result).toMatchObject({
      estado: 'BORRADOR',
      revision: 'RV01',
      aprobo: null,
      fechaAprobacion: null,
      evidenciaAprobacion: null,
    });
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
      {
        majorVersion: true,
        comment: 'Versión firmada',
        nombreArchivo: 'resolucion-v2.pdf',
      },
      mockUser,
    );

    expect(alfrescoService.updateContent).toHaveBeenCalledWith(
      'alf-doc-1',
      expect.any(Blob),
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
});
