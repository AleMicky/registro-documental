import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { PermisosGranularesService } from './permisos-granulares.service';

describe('PermisosGranularesService (Keycloak JWT)', () => {
  function setup(isAdmin = false) {
    const alfresco = { isAppAdmin: vi.fn().mockReturnValue(isAdmin) };
    const service = new PermisosGranularesService(
      alfresco as unknown as AlfrescoService,
    );
    return { service };
  }

  it('permite CONSULTAR y bloquea DESCARGAR si el JWT de Keycloak solo tiene doc_consultar', async () => {
    const { service } = setup(false);
    const user: AuthenticatedUser = {
      sub: 'sub-5',
      username: 'ebaldiviezo',
      email: 'ebaldiviezo@corani.bo',
      name: 'Esteban Baldiviezo',
      roles: ['doc_consultar'],
    };

    await expect(
      service.assertPermiso(user, 'CONSULTAR'),
    ).resolves.toBeUndefined();
    await expect(service.assertPermiso(user, 'DESCARGAR')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.assertPermiso(user, 'APROBAR')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('permite APROBAR y REVISAR cuando el JWT de Keycloak contiene los roles correspondientes', async () => {
    const { service } = setup(false);
    const user: AuthenticatedUser = {
      sub: 'sub-1',
      username: 'jrodriguez',
      email: 'jrodriguez@corani.bo',
      name: 'Julio Rodriguez',
      roles: ['doc_consultar', 'doc_descargar', 'doc_revisar', 'doc_aprobar'],
    };

    await expect(
      service.assertPermiso(user, 'DESCARGAR'),
    ).resolves.toBeUndefined();
    await expect(
      service.assertPermiso(user, 'APROBAR'),
    ).resolves.toBeUndefined();
    await expect(service.assertPermiso(user, 'ELIMINAR')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('otorga acceso total a administradores de aplicación (Keycloak adminRoles)', async () => {
    const { service } = setup(true);
    const admin: AuthenticatedUser = {
      sub: 'sub-admin',
      username: 'jarnez',
      email: 'jarnez@corani.bo',
      name: 'Julio Arnez',
      roles: ['registro_admin'],
    };

    const permisos = await service.resolverPermisosEfectivos(admin);
    expect(permisos.esAdmin).toBe(true);
    expect(permisos.puedeDescargar).toBe(true);
    expect(permisos.puedeAprobar).toBe(true);
    expect(permisos.puedeEliminar).toBe(true);
  });
});
