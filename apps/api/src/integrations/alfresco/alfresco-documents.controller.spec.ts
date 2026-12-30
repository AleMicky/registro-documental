import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../modules/auth';
import { AlfrescoDocumentsController } from './alfresco-documents.controller';
import type { AlfrescoService } from './alfresco.service';
import type { AlfrescoThumbnailService } from './alfresco-thumbnail.service';
import {
  type NodeAccessPolicy,
  NodeAccessPolicyRegistry,
} from './node-access-policy.registry';
import type { UploadedFilePayload } from './types/alfresco.types';

const user = { username: 'u', roles: [] } as unknown as AuthenticatedUser;
const archivo = (originalname: string) =>
  ({
    originalname,
    mimetype: 'text/plain',
    size: 1,
    path: __filename,
  }) as UploadedFilePayload;

describe('AlfrescoDocumentsController: formatos', () => {
  const alfresco = {
    assertUserNodePermission: vi.fn(),
    uploadDocument: vi.fn(),
    updateContent: vi.fn(),
  };
  const registry = new NodeAccessPolicyRegistry();
  registry.register({
    assert: vi.fn(),
    assertFileAllowed: (nombre: string) =>
      nombre.endsWith('.pdf')
        ? Promise.resolve()
        : Promise.reject(new BadRequestException()),
  } as unknown as NodeAccessPolicy);
  const controller = new AlfrescoDocumentsController(
    alfresco as unknown as AlfrescoService,
    registry,
    {} as AlfrescoThumbnailService,
  );

  it('no sube ni versiona un formato no permitido, tampoco al renombrar', async () => {
    const intentos = [
      controller.uploadDocument(archivo('a.exe'), {}, user),
      controller.uploadDocument(archivo('a.pdf'), { name: 'a.exe' }, user),
      controller.updateContent('n1', archivo('a.exe'), {}, user),
      controller.updateContent('n1', archivo('a.pdf'), { name: 'a.exe' }, user),
    ];
    for (const intento of intentos) {
      await expect(intento).rejects.toThrow(BadRequestException);
    }
    expect(alfresco.uploadDocument).not.toHaveBeenCalled();
    expect(alfresco.updateContent).not.toHaveBeenCalled();
  });

  it('acepta un formato permitido', async () => {
    await controller.uploadDocument(archivo('a.pdf'), {}, user);
    await controller.updateContent('n1', archivo('a.pdf'), {}, user);
    expect(alfresco.uploadDocument).toHaveBeenCalledTimes(1);
    expect(alfresco.updateContent).toHaveBeenCalledTimes(1);
  });
});
