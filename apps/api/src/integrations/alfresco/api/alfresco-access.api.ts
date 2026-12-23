import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type {
  AlfrescoEffectiveNodePermissions,
  AlfrescoNode,
  AlfrescoNodeAction,
  AlfrescoSiteRole,
  AlfrescoUserContext,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
  AlfrescoSiteRoleEntry,
  AlfrescoGroupEntry,
  READ_PERMISSIONS,
  WRITE_PERMISSIONS,
  EDIT_PERMISSIONS,
  DELETE_PERMISSIONS,
  MANAGE_PERMISSIONS,
  READ_SITE_ROLES,
  WRITE_SITE_ROLES,
  EDIT_SITE_ROLES,
  DELETE_SITE_ROLES,
} from './alfresco-api.types';

export class AlfrescoAccessApi extends AlfrescoApiBase {
  async checkUserNodePermissions(
    nodeId: string,
    userOrUsername: string | AlfrescoUserContext,
    options: { siteId?: string; ownerUsername?: string | null } = {},
  ): Promise<AlfrescoEffectiveNodePermissions> {
    const targetId = this.resolveNodeId(nodeId);
    const user: AlfrescoUserContext =
      typeof userOrUsername === 'string'
        ? { username: userOrUsername.trim() }
        : {
            username: userOrUsername.username.trim(),
            roles: userOrUsername.roles,
          };
    const trimmedPersonId = user.username;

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

    const nodePath = node.path?.name
      ? `${node.path.name}/${node.name}`
      : node.name;
    const resolvedSiteId =
      options.siteId?.trim() || this.extractSiteIdFromPath(nodePath);

    if (this.isAppAdmin(user)) {
      return {
        nodeId: node.id,
        nodeName: node.name,
        nodePath,
        isFolder: node.isFolder,
        siteId: resolvedSiteId,
        siteRole: null,
        username: trimmedPersonId,
        canRead: true,
        canCreate: node.isFolder,
        canEdit: true,
        canDelete: true,
        canManagePermissions: true,
        reason: 'Cuenta con permisos de administrador.',
      };
    }

    const [userGroups, siteRole] = await Promise.all([
      this.getUserGroupIds(trimmedPersonId),
      resolvedSiteId
        ? this.getUserSiteRole(trimmedPersonId, resolvedSiteId)
        : Promise.resolve(null),
    ]);

    const authorities = new Set<string>([
      trimmedPersonId,
      'GROUP_EVERYONE',
      ...userGroups,
    ]);

    if (authorities.has('GROUP_ALFRESCO_ADMINISTRATORS')) {
      return {
        nodeId: node.id,
        nodeName: node.name,
        nodePath,
        isFolder: node.isFolder,
        siteId: resolvedSiteId,
        siteRole,
        username: trimmedPersonId,
        canRead: true,
        canCreate: node.isFolder,
        canEdit: true,
        canDelete: true,
        canManagePermissions: true,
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

    const isOwner = Boolean(
      trimmedPersonId &&
      ((options.ownerUsername &&
        options.ownerUsername.trim().toLowerCase() ===
          trimmedPersonId.toLowerCase()) ||
        (node.createdByUser?.id &&
          node.createdByUser.id.trim().toLowerCase() ===
            trimmedPersonId.toLowerCase())),
    );

    const evaluate = (
      allowedSet: Set<string>,
      siteRoleSet: Set<string>,
      ownerFallback = false,
    ): boolean => {
      const denied = matchingEntries.some(
        (entry) =>
          entry.accessStatus === 'DENIED' && allowedSet.has(entry.name),
      );
      if (denied) return false;

      const allowed = matchingEntries.some(
        (entry) =>
          entry.accessStatus === 'ALLOWED' && allowedSet.has(entry.name),
      );
      if (allowed) return true;

      if (inheritanceEnabled && siteRole && siteRoleSet.has(siteRole)) {
        return true;
      }

      if (ownerFallback && isOwner) {
        return true;
      }

      return false;
    };

    const canRead = evaluate(READ_PERMISSIONS, READ_SITE_ROLES, true);
    const canCreate =
      node.isFolder && evaluate(WRITE_PERMISSIONS, WRITE_SITE_ROLES, false);
    const canEdit = evaluate(EDIT_PERMISSIONS, EDIT_SITE_ROLES, true);
    const canDelete = evaluate(DELETE_PERMISSIONS, DELETE_SITE_ROLES, true);
    const canManagePermissions = evaluate(
      MANAGE_PERMISSIONS,
      DELETE_SITE_ROLES,
      false,
    );

    let reason = 'La cuenta no tiene permisos sobre este recurso en Alfresco.';
    if (canManagePermissions) {
      reason = siteRole
        ? `Permiso completo verificado (${siteRole}).`
        : 'La cuenta tiene permisos de coordinador sobre este nodo.';
    } else if (canEdit || canCreate) {
      reason = siteRole
        ? `Permiso de escritura verificado (${siteRole}).`
        : 'La cuenta tiene permisos de escritura sobre este recurso.';
    } else if (canRead) {
      reason = siteRole
        ? `Tu rol en el sitio (${siteRole}) solo permite lectura.`
        : 'La cuenta solo tiene permisos de lectura sobre este recurso.';
    }

    return {
      nodeId: node.id,
      nodeName: node.name,
      nodePath,
      isFolder: node.isFolder,
      siteId: resolvedSiteId,
      siteRole,
      username: trimmedPersonId,
      canRead,
      canCreate,
      canEdit,
      canDelete,
      canManagePermissions,
      reason,
    };
  }

  async assertUserNodePermission(
    nodeId: string,
    user: AlfrescoUserContext,
    action: AlfrescoNodeAction,
    options: { siteId?: string; ownerUsername?: string | null } = {},
  ): Promise<AlfrescoEffectiveNodePermissions> {
    const permissions = await this.checkUserNodePermissions(
      nodeId,
      user,
      options,
    );

    const allowedByAction: Record<AlfrescoNodeAction, boolean> = {
      read: permissions.canRead,
      create: permissions.canCreate,
      edit: permissions.canEdit,
      delete: permissions.canDelete,
    };

    if (!allowedByAction[action]) {
      const actionLabels: Record<AlfrescoNodeAction, string> = {
        read: 'consultar o descargar',
        create: 'cargar o crear elementos en',
        edit: 'editar o versionar',
        delete: 'eliminar',
      };
      throw new ForbiddenException(
        `No tiene permisos en Alfresco para ${actionLabels[action]} "${permissions.nodeName}". ${permissions.reason}`,
      );
    }

    return permissions;
  }

  async getUserGroupIds(personId: string): Promise<Set<string>> {
    if (!personId) {
      return new Set();
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(personId)}/groups`,
      { maxItems: 200 },
    );

    try {
      const data = await this.requestJson<
        AlfrescoListResponse<AlfrescoGroupEntry>
      >(url, { method: 'GET' });
      return new Set(data.list.entries.map((item) => item.entry.id));
    } catch (error) {
      if (error instanceof NotFoundException) {
        return new Set();
      }
      this.logger.warn(
        `No se pudieron consultar los grupos de "${personId}" en Alfresco.`,
      );
      return new Set();
    }
  }

  async getUserSiteRole(
    personId: string,
    siteId: string,
  ): Promise<AlfrescoSiteRole | null> {
    if (!personId || !siteId) {
      return null;
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(personId)}/sites/${encodeURIComponent(siteId)}`,
    );

    try {
      const data = await this.requestJson<
        AlfrescoEntryResponse<AlfrescoSiteRoleEntry>
      >(url, { method: 'GET' });
      return data.entry?.role ?? data.entry?.site?.role ?? null;
    } catch {
      return null;
    }
  }
}
