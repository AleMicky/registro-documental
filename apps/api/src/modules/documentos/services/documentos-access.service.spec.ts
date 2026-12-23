import type { NivelesConfidencialidadService } from '../../catalogos/services/niveles-confidencialidad.service';
import { ForbiddenException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import {
  Documento,
  DocumentoConfidencialidad,
} from '../entities/documento.entity';
import { DocumentosAccessService } from './documentos-access.service';

const mockUser: AuthenticatedUser = {
  sub: 'user-1',
  username: 'operador.normal',
  email: 'operador@ende.bo',
  name: 'Operador Normal',
  roles: ['registro_operador'],
};

const nivelesMock = {
  list: () =>
    Promise.resolve([
      { codigo: 'RESERVADA', requiereAutorizacionEspecial: true },
      { codigo: 'RESTRINGIDO', requiereAutorizacionEspecial: true },
    ]),
} as unknown as NivelesConfidencialidadService;

describe('DocumentosAccessService', () => {
  let service: DocumentosAccessService;
  let repo: { findOne: ReturnType<typeof vi.fn> };
  let alfrescoService: {
    isAppAdmin: ReturnType<typeof vi.fn>;
    assertUserNodePermission: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = { findOne: vi.fn() };
    alfrescoService = {
      isAppAdmin: vi.fn(() => false),
      assertUserNodePermission: vi.fn(() => Promise.resolve({})),
    };

    service = new DocumentosAccessService(
      repo as unknown as Repository<Documento>,
      alfrescoService as unknown as AlfrescoService,
      nivelesMock,
    );
  });

  it('bloquea la consulta de documentos RESERVADA a usuarios sin rol autorizado', async () => {
    repo.findOne.mockResolvedValueOnce({
      id: 'doc-reservado',
      alfrescoNodeId: 'alf-res-1',
      confidencialidad: DocumentoConfidencialidad.RESERVADA,
      creadoPor: 'gerente.general',
    } as Documento);

    await expect(service.findOne('doc-reservado', mockUser)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
