import { Injectable } from '@nestjs/common';
import { AlfrescoService } from '../../integrations/alfresco';
import { KeycloakAdminService } from '../../integrations/keycloak';
import { SeguridadAutoProteccionService } from './services/seguridad-auto-proteccion.service';
import { SeguridadMappersService } from './services/seguridad-mappers.service';
import { SeguridadUsuarioSyncService } from './services/seguridad-usuario-sync.service';
import { SeguridadGrupoSyncService } from './services/seguridad-grupo-sync.service';
import { SeguridadUsuariosService } from './services/seguridad-usuarios.service';
import { SeguridadTwoFactorService } from './services/seguridad-two-factor.service';
import { SeguridadRolesService } from './services/seguridad-roles.service';
import { SeguridadGruposService } from './services/seguridad-grupos.service';
import { SeguridadImportacionService } from './services/seguridad-importacion.service';
import { SeguridadReconciliacionService } from './services/seguridad-reconciliacion.service';

@Injectable()
export class SeguridadService {
  readonly getMiAcceso: SeguridadTwoFactorService['getMiAcceso'];
  readonly checkHealth: SeguridadTwoFactorService['checkHealth'];
  readonly listUsuarios: SeguridadUsuariosService['listUsuarios'];
  readonly getUsuarioDetalle: SeguridadUsuariosService['getUsuarioDetalle'];
  readonly createUsuario: SeguridadUsuariosService['createUsuario'];
  readonly updateUsuario: SeguridadUsuariosService['updateUsuario'];
  readonly resetUsuarioPassword: SeguridadUsuariosService['resetUsuarioPassword'];
  readonly getMiTwoFactorStatus: SeguridadTwoFactorService['getMiTwoFactorStatus'];
  readonly getUsuarioTwoFactorStatus: SeguridadTwoFactorService['getUsuarioTwoFactorStatus'];
  readonly requireUsuarioTwoFactor: SeguridadTwoFactorService['requireUsuarioTwoFactor'];
  readonly clearRequireUsuarioTwoFactor: SeguridadTwoFactorService['clearRequireUsuarioTwoFactor'];
  readonly resetUsuarioTwoFactor: SeguridadTwoFactorService['resetUsuarioTwoFactor'];
  readonly deleteUsuario: SeguridadUsuariosService['deleteUsuario'];
  readonly syncUsuarioRoles: SeguridadUsuariosService['syncUsuarioRoles'];
  readonly syncUsuarioGrupos: SeguridadUsuariosService['syncUsuarioGrupos'];
  readonly listRoles: SeguridadRolesService['listRoles'];
  readonly getRolDetalle: SeguridadRolesService['getRolDetalle'];
  readonly createRol: SeguridadRolesService['createRol'];
  readonly updateRol: SeguridadRolesService['updateRol'];
  readonly deleteRol: SeguridadRolesService['deleteRol'];
  readonly listGrupos: SeguridadGruposService['listGrupos'];
  readonly getGrupoDetalle: SeguridadGruposService['getGrupoDetalle'];
  readonly createGrupo: SeguridadGruposService['createGrupo'];
  readonly updateGrupo: SeguridadGruposService['updateGrupo'];
  readonly deleteGrupo: SeguridadGruposService['deleteGrupo'];
  readonly syncGrupoRoles: SeguridadGruposService['syncGrupoRoles'];
  readonly addGrupoMiembros: SeguridadGruposService['addGrupoMiembros'];
  readonly removeGrupoMiembro: SeguridadGruposService['removeGrupoMiembro'];
  readonly listAlfrescoUsuariosParaImportar: SeguridadImportacionService['listAlfrescoUsuariosParaImportar'];
  readonly importarUsuariosAlfresco: SeguridadImportacionService['importarUsuariosAlfresco'];
  readonly getReconciliacion: SeguridadReconciliacionService['getReconciliacion'];
  readonly ejecutarReconciliacion: SeguridadReconciliacionService['ejecutarReconciliacion'];

  constructor(
    keycloakAdmin: KeycloakAdminService,
    alfrescoService: AlfrescoService,
  ) {
    const mappers = new SeguridadMappersService(keycloakAdmin, alfrescoService);
    const userSync = new SeguridadUsuarioSyncService(
      keycloakAdmin,
      alfrescoService,
    );
    const groupSync = new SeguridadGrupoSyncService(
      keycloakAdmin,
      alfrescoService,
    );
    const autoProteccion = new SeguridadAutoProteccionService(
      keycloakAdmin,
      alfrescoService,
    );
    const usuarios = new SeguridadUsuariosService(
      keycloakAdmin,
      alfrescoService,
      mappers,
      userSync,
      groupSync,
      autoProteccion,
    );
    const twoFactor = new SeguridadTwoFactorService(
      keycloakAdmin,
      alfrescoService,
    );
    const roles = new SeguridadRolesService(
      keycloakAdmin,
      alfrescoService,
      mappers,
    );
    const grupos = new SeguridadGruposService(
      keycloakAdmin,
      alfrescoService,
      mappers,
      groupSync,
      autoProteccion,
    );
    const importacion = new SeguridadImportacionService(
      keycloakAdmin,
      alfrescoService,
      mappers,
    );
    const reconciliacion = new SeguridadReconciliacionService(
      keycloakAdmin,
      alfrescoService,
    );

    this.getMiAcceso = twoFactor.getMiAcceso.bind(twoFactor);
    this.checkHealth = twoFactor.checkHealth.bind(twoFactor);
    this.listUsuarios = usuarios.listUsuarios.bind(usuarios);
    this.getUsuarioDetalle = usuarios.getUsuarioDetalle.bind(usuarios);
    this.createUsuario = usuarios.createUsuario.bind(usuarios);
    this.updateUsuario = usuarios.updateUsuario.bind(usuarios);
    this.resetUsuarioPassword = usuarios.resetUsuarioPassword.bind(usuarios);
    this.getMiTwoFactorStatus = twoFactor.getMiTwoFactorStatus.bind(twoFactor);
    this.getUsuarioTwoFactorStatus =
      twoFactor.getUsuarioTwoFactorStatus.bind(twoFactor);
    this.requireUsuarioTwoFactor =
      twoFactor.requireUsuarioTwoFactor.bind(twoFactor);
    this.clearRequireUsuarioTwoFactor =
      twoFactor.clearRequireUsuarioTwoFactor.bind(twoFactor);
    this.resetUsuarioTwoFactor =
      twoFactor.resetUsuarioTwoFactor.bind(twoFactor);
    this.deleteUsuario = usuarios.deleteUsuario.bind(usuarios);
    this.syncUsuarioRoles = usuarios.syncUsuarioRoles.bind(usuarios);
    this.syncUsuarioGrupos = usuarios.syncUsuarioGrupos.bind(usuarios);
    this.listRoles = roles.listRoles.bind(roles);
    this.getRolDetalle = roles.getRolDetalle.bind(roles);
    this.createRol = roles.createRol.bind(roles);
    this.updateRol = roles.updateRol.bind(roles);
    this.deleteRol = roles.deleteRol.bind(roles);
    this.listGrupos = grupos.listGrupos.bind(grupos);
    this.getGrupoDetalle = grupos.getGrupoDetalle.bind(grupos);
    this.createGrupo = grupos.createGrupo.bind(grupos);
    this.updateGrupo = grupos.updateGrupo.bind(grupos);
    this.deleteGrupo = grupos.deleteGrupo.bind(grupos);
    this.syncGrupoRoles = grupos.syncGrupoRoles.bind(grupos);
    this.addGrupoMiembros = grupos.addGrupoMiembros.bind(grupos);
    this.removeGrupoMiembro = grupos.removeGrupoMiembro.bind(grupos);
    this.listAlfrescoUsuariosParaImportar =
      importacion.listAlfrescoUsuariosParaImportar.bind(importacion);
    this.importarUsuariosAlfresco =
      importacion.importarUsuariosAlfresco.bind(importacion);
    this.getReconciliacion =
      reconciliacion.getReconciliacion.bind(reconciliacion);
    this.ejecutarReconciliacion =
      reconciliacion.ejecutarReconciliacion.bind(reconciliacion);
  }
}
