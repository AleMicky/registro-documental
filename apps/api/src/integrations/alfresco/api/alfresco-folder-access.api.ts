import { ConfigService } from '@nestjs/config';
import type {
  AlfrescoFolderPermissions,
  AlfrescoNode,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import { AlfrescoAccessApi } from './alfresco-access.api';
import {
  AlfrescoEntryResponse,
  WRITE_PERMISSIONS,
  WRITE_SITE_ROLES,
} from './alfresco-api.types';

export class AlfrescoFolderAccessApi extends AlfrescoApiBase {
  constructor(
    configService: ConfigService,
    private readonly access: AlfrescoAccessApi,
  ) {
    super(configService);
  }

  async checkUserFolderPermissions(
    folderId: string,
    personId: string,
    siteId?: string,
    userRoles?: string[],
  ): Promise<AlfrescoFolderPermissions> {
    const targetId = this.resolveNodeId(folderId);
    const trimmedPersonId = personId.trim();

    const nodeUrl = this.buildCoreUrl(
      `/nodes/${encodeURIComponent(targetId)}`,
      {
        include: 'path,properties,permissions,allowableOperations',
      },
    );
    const nodeData = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoNode>
    >(nodeUrl, { method: 'GET' });
    const node = nodeData.entry;

    const folderPath = node.path?.name
      ? `${node.path.name}/${node.name}`
      : node.name;
    const descripcion = node.properties?.['cm:description'];
    const detalle = {
      folderDescription:
        typeof descripcion === 'string' ? descripcion.trim() || null : null,
      folderModifiedAt: node.modifiedAt ?? null,
      folderModifiedBy: node.modifiedByUser?.displayName ?? null,
    };
    const resolvedSiteId =
      siteId?.trim() || this.extractSiteIdFromPath(folderPath);

    if (!node.isFolder) {
      return {
        folderId: node.id,
        folderName: node.name,
        ...detalle,
        folderPath,
        siteId: resolvedSiteId,
        siteRole: null,
        username: trimmedPersonId,
        canUpload: false,
        reason: 'El nodo seleccionado no es una carpeta.',
      };
    }

    if (this.isAppAdmin({ username: trimmedPersonId, roles: userRoles })) {
      return {
        folderId: node.id,
        folderName: node.name,
        ...detalle,
        folderPath,
        siteId: resolvedSiteId,
        siteRole: null,
        username: trimmedPersonId,
        canUpload: true,
        reason: 'Cuenta con permisos de administrador en Alfresco.',
      };
    }

    const [userGroups, siteRole] = await Promise.all([
      this.access.getUserGroupIds(trimmedPersonId),
      resolvedSiteId
        ? this.access.getUserSiteRole(trimmedPersonId, resolvedSiteId)
        : Promise.resolve(null),
    ]);

    const authorities = new Set<string>([
      trimmedPersonId,
      'GROUP_EVERYONE',
      ...userGroups,
    ]);

    if (authorities.has('GROUP_ALFRESCO_ADMINISTRATORS')) {
      return {
        folderId: node.id,
        folderName: node.name,
        ...detalle,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: true,
        reason: 'Cuenta con permisos de administrador en Alfresco.',
      };
    }

    const inheritanceEnabled = node.permissions?.isInheritanceEnabled !== false;
    const permissionEntries = [
      ...(node.permissions?.locallySet ?? []),
      ...(inheritanceEnabled ? (node.permissions?.inherited ?? []) : []),
    ];

    const matchingEntries = permissionEntries.filter((entry) =>
      authorities.has(entry.authorityId),
    );

    const hasExplicitDeny = matchingEntries.some(
      (entry) =>
        entry.accessStatus === 'DENIED' && WRITE_PERMISSIONS.has(entry.name),
    );
    if (hasExplicitDeny) {
      return {
        folderId: node.id,
        folderName: node.name,
        ...detalle,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: false,
        reason: 'La cuenta tiene restringida la carga en esta carpeta.',
      };
    }

    const hasExplicitAllow = matchingEntries.some(
      (entry) =>
        entry.accessStatus === 'ALLOWED' && WRITE_PERMISSIONS.has(entry.name),
    );
    if (hasExplicitAllow) {
      return {
        folderId: node.id,
        folderName: node.name,
        ...detalle,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: true,
        reason: siteRole
          ? `Permiso verificado en Alfresco (${siteRole}).`
          : 'La cuenta tiene permisos de escritura en esta carpeta.',
      };
    }

    if (inheritanceEnabled && siteRole) {
      const canUploadByRole = WRITE_SITE_ROLES.has(siteRole);
      return {
        folderId: node.id,
        folderName: node.name,
        ...detalle,
        folderPath,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canUpload: canUploadByRole,
        reason: canUploadByRole
          ? `Permiso verificado por rol en el sitio (${siteRole}).`
          : `Tu rol en el sitio (${siteRole}) solo permite lectura.`,
      };
    }

    return {
      folderId: node.id,
      folderName: node.name,
      ...detalle,
      folderPath,
      siteId: resolvedSiteId,
      siteRole: inheritanceEnabled ? siteRole : null,
      username: trimmedPersonId,
      canUpload: false,
      reason: 'La cuenta no tiene permisos de carga en esta carpeta.',
    };
  }
}
