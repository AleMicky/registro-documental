import { ForbiddenException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NodeAccessPolicyRegistry } from '../../../integrations/alfresco';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { NivelesConfidencialidadService } from '../../catalogos/services/niveles-confidencialidad.service';
import type { PermisosGranularesService } from '../../seguridad/services/permisos-granulares.service';
import type { Documento } from '../entities/documento.entity';
import { DocumentoNodeAccessPolicy } from './documento-node-access.policy';
import { DocumentosAccessService } from './documentos-access.service';

const user: AuthenticatedUser = {
  sub: 'u1',
  username: 'operador',
  email: 'operador@ende.bo',
  name: 'Operador',
  roles: [],
};

describe('DocumentoNodeAccessPolicy', () => {
  const findOne = vi.fn();
  const find = vi.fn();
  const assertPermiso = vi.fn();
  let policy: DocumentoNodeAccessPolicy;

  beforeEach(() => {
    vi.resetAllMocks();
    const repo = { findOne, find } as unknown as Repository<Documento>;
    const access = new DocumentosAccessService(
      repo,
      { isAppAdmin: () => false } as unknown as AlfrescoService,
      {
        list: () =>
          Promise.resolve([
            { codigo: 'RESTRINGIDO', requiereAutorizacionEspecial: true },
            { codigo: 'INTERNO', requiereAutorizacionEspecial: false },
          ]),
      } as unknown as NivelesConfidencialidadService,
    );
    policy = new DocumentoNodeAccessPolicy(
      repo,
      new NodeAccessPolicyRegistry(),
      access,
      { assertPermiso } as unknown as PermisosGranularesService,
    );
  });

  it('bloquea la descarga de un documento de nivel restringido', async () => {
    findOne.mockResolvedValue({
      confidencialidad: 'RESTRINGIDO',
      creadoPor: 'otro',
    });

    await expect(policy.assert('n1', user, 'download')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('exige el permiso de descarga y normaliza el identificador', async () => {
    findOne.mockResolvedValue({ id: 'd1', confidencialidad: 'INTERNO' });

    await policy.assert('workspace://SpacesStore/n1;1.0', user, 'download');

    expect(findOne).toHaveBeenCalledWith({ where: { alfrescoNodeId: 'n1' } });
    expect(assertPermiso).toHaveBeenCalledWith(user, 'DESCARGAR');
  });

  it('oculta de los listados los documentos restringidos ajenos', async () => {
    find.mockResolvedValue([{ alfrescoNodeId: 'n1', creadoPor: 'otro' }]);

    const hidden = await policy.getHidden(['n1', 'n2'], user);

    expect([...hidden]).toEqual(['n1']);
  });

  it('no restringe los archivos sin ficha documental', async () => {
    findOne.mockResolvedValue(null);

    await policy.assert('n1', user, 'download');

    expect(assertPermiso).not.toHaveBeenCalled();
  });
});
