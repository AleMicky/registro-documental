import { existsSync, readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AlfrescoService,
  UploadedFilePayload,
} from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosRestauracionService } from './documentos-restauracion.service';
import type { DocumentosVersionesService } from './documentos-versiones.service';

const user = { username: 'ana.gomez', roles: [] } as unknown as AuthenticatedUser;
const dto = { motivo: 'Se subió otro archivo' };

describe('DocumentosRestauracionService', () => {
  const alfresco = { listVersions: vi.fn(), downloadVersionContent: vi.fn() };
  const access = { findOne: vi.fn() };
  const versiones = { uploadNewVersion: vi.fn() };
  let service: DocumentosRestauracionService;

  beforeEach(() => {
    vi.resetAllMocks();
    access.findOne.mockResolvedValue({ id: 'd1', alfrescoNodeId: 'n1' });
    alfresco.listVersions.mockResolvedValue({
      items: [
        { id: '1.1', name: 'plano.pdf' },
        {
          id: '1.0',
          name: 'plano.docx',
          content: { mimeType: 'application/msword', sizeInBytes: 7 },
        },
      ],
    });
    alfresco.downloadVersionContent.mockImplementation(() =>
      Promise.resolve({
        stream: Readable.from([Buffer.from('antiguo')]),
        contentType: 'application/octet-stream',
      }),
    );
    service = new DocumentosRestauracionService(
      alfresco as unknown as AlfrescoService,
      access as unknown as DocumentosAccessService,
      versiones as unknown as DocumentosVersionesService,
    );
  });

  it('sube el contenido antiguo como versión nueva y borra el temporal', async () => {
    let subido = '';
    let ruta = '';
    versiones.uploadNewVersion.mockImplementation(
      (_id: string, file: UploadedFilePayload) => {
        ruta = file.path;
        subido = readFileSync(file.path, 'utf8');
        return Promise.resolve({ id: 'd1', versionLabel: '1.2' });
      },
    );

    const result = await service.restaurar('d1', '1.0', dto, user);

    expect(result.versionLabel).toBe('1.2');
    expect(access.findOne).toHaveBeenCalledWith('d1', user);
    expect(alfresco.downloadVersionContent).toHaveBeenCalledWith('n1', '1.0');
    expect(versiones.uploadNewVersion).toHaveBeenCalledWith(
      'd1',
      expect.objectContaining({
        originalname: 'plano.docx',
        mimetype: 'application/msword',
        size: 7,
      }),
      { comment: 'Restaurada desde la versión 1.0: Se subió otro archivo' },
      user,
    );
    expect(subido).toBe('antiguo');
    expect(existsSync(ruta)).toBe(false);
  });

  it('borra el temporal si la subida es rechazada', async () => {
    let ruta = '';
    versiones.uploadNewVersion.mockImplementation(
      (_id: string, file: UploadedFilePayload) => {
        ruta = file.path;
        return Promise.reject(new ForbiddenException());
      },
    );

    await expect(service.restaurar('d1', '1.0', dto, user)).rejects.toThrow(
      ForbiddenException,
    );
    expect(ruta).not.toBe('');
    expect(existsSync(ruta)).toBe(false);
  });

  it('rechaza la versión actual y las que no existen', async () => {
    await expect(service.restaurar('d1', '1.1', dto, user)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.restaurar('d1', '9.9', dto, user)).rejects.toThrow(
      NotFoundException,
    );
    expect(alfresco.downloadVersionContent).not.toHaveBeenCalled();
    expect(versiones.uploadNewVersion).not.toHaveBeenCalled();
  });
});
