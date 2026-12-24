import { type AlfrescoPerson } from '../../../integrations/alfresco';
import {
  fetchAllPages,
  type KeycloakGroupRepresentation,
} from '../../../integrations/keycloak';
import type {
  ReconciliacionEjecutarResult,
  ReconciliacionGroupIssue,
  ReconciliacionItemResult,
  ReconciliacionPreviewResponse,
  ReconciliacionUserIssue,
} from '../types/alfresco-sync.types';
import { SeguridadBaseService } from './seguridad-base.service';

export class SeguridadReconciliacionService extends SeguridadBaseService {
  // ==================== RECONCILIACIÓN KEYCLOAK ↔ ALFRESCO ====================

  async getReconciliacion(): Promise<ReconciliacionPreviewResponse> {
    const [kcUsers, kcGroupsTree, alfPeople, alfGroupsRes] = await Promise.all([
      this.keycloakAdmin.listAllUsers(100),
      fetchAllPages((first, max) =>
        this.keycloakAdmin.listGroups({ first, max }),
      ),
      this.alfrescoService.listAllPeople(100),
      this.alfrescoService.listGroups({ maxItems: 200 }),
    ]);

    const alfPeopleByLower = new Map<string, AlfrescoPerson>(
      alfPeople.map((person) => [person.id.toLowerCase(), person]),
    );
    const alfGroupIds = new Set<string>(
      alfGroupsRes.items.map((group) => group.id),
    );

    const userIssues: ReconciliacionUserIssue[] = [];
    for (const user of kcUsers) {
      const username = user.username?.trim();
      if (!username) continue;

      const alf = alfPeopleByLower.get(username.toLowerCase());
      const fullName =
        [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
        username;

      if (!alf) {
        userIssues.push({
          keycloakUserId: user.id,
          username,
          fullName,
          email: user.email ?? '',
          keycloakEnabled: Boolean(user.enabled),
          alfrescoEnabled: null,
          issueType: 'missing_in_alfresco',
        });
      } else if (Boolean(user.enabled) !== (alf.enabled !== false)) {
        userIssues.push({
          keycloakUserId: user.id,
          username,
          fullName,
          email: user.email ?? '',
          keycloakEnabled: Boolean(user.enabled),
          alfrescoEnabled: alf.enabled !== false,
          issueType: 'status_mismatch',
        });
      }
    }

    const flatKcGroups = this.flattenKeycloakGroupsWithParent(kcGroupsTree);
    const groupIssues: ReconciliacionGroupIssue[] = [];

    for (const item of flatKcGroups) {
      const alfGroupId = this.resolveAlfrescoGroupId(item.group);
      if (!alfGroupIds.has(alfGroupId)) {
        groupIssues.push({
          keycloakGroupId: item.group.id,
          name: item.group.name,
          path: item.group.path,
          alfrescoGroupId: alfGroupId,
          parentAlfrescoGroupId: item.parentAlfrescoGroupId,
          issueType: 'missing_in_alfresco',
        });
      }
    }

    const usersMissingInAlfresco = userIssues.filter(
      (i) => i.issueType === 'missing_in_alfresco',
    ).length;
    const usersStatusMismatch = userIssues.filter(
      (i) => i.issueType === 'status_mismatch',
    ).length;

    return {
      summary: {
        keycloakUsers: kcUsers.length,
        alfrescoUsers: alfPeople.length,
        keycloakGroups: flatKcGroups.length,
        alfrescoGroups: alfGroupsRes.items.length,
        usersMissingInAlfresco,
        usersStatusMismatch,
        groupsMissingInAlfresco: groupIssues.length,
        isInSync: userIssues.length === 0 && groupIssues.length === 0,
      },
      userIssues,
      groupIssues,
    };
  }

  async ejecutarReconciliacion(): Promise<ReconciliacionEjecutarResult> {
    const preview = await this.getReconciliacion();
    const items: ReconciliacionItemResult[] = [];
    let repairedUsers = 0;
    let repairedGroups = 0;
    let repairedMemberships = 0;
    let failedCount = 0;

    // 1. Reparar grupos faltantes en Alfresco (orden padre -> hijo)
    for (const groupIssue of preview.groupIssues) {
      try {
        await this.alfrescoService.ensureGroupExists({
          id: groupIssue.alfrescoGroupId,
          displayName: groupIssue.name,
          parentGroupId: groupIssue.parentAlfrescoGroupId,
        });
        repairedGroups += 1;
        items.push({
          kind: 'group',
          identifier: groupIssue.alfrescoGroupId,
          status: 'repaired',
          detail: `Grupo "${groupIssue.name}" aprovisionado en Alfresco.`,
        });
      } catch (error) {
        failedCount += 1;
        items.push({
          kind: 'group',
          identifier: groupIssue.alfrescoGroupId,
          status: 'failed',
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    }

    // 2. Reparar usuarios faltantes o con estado enabled distinto
    for (const userIssue of preview.userIssues) {
      try {
        if (userIssue.issueType === 'missing_in_alfresco') {
          await this.alfrescoService.ensureUserExists({
            username: userIssue.username,
            name: userIssue.fullName,
            email: userIssue.email,
            enabled: userIssue.keycloakEnabled,
          });
        } else {
          await this.alfrescoService.updateUser(userIssue.username, {
            enabled: userIssue.keycloakEnabled,
            createIfMissing: false,
          });
        }
        repairedUsers += 1;
        items.push({
          kind: 'user',
          identifier: userIssue.username,
          status: 'repaired',
          detail:
            userIssue.issueType === 'missing_in_alfresco'
              ? 'Usuario creado en Alfresco.'
              : `Estado sincronizado a enabled=${String(userIssue.keycloakEnabled)}.`,
        });

        // Re-sincronizar membresías de grupos del usuario
        const kcUserGroups = await this.keycloakAdmin
          .getUserGroups(userIssue.keycloakUserId)
          .catch(() => []);
        for (const group of kcUserGroups) {
          const alfGroupId = this.resolveAlfrescoGroupId(group);
          try {
            await this.alfrescoService.addGroupMember(
              alfGroupId,
              userIssue.username,
              'PERSON',
            );
            repairedMemberships += 1;
          } catch {
            // Ignora si el grupo aún no existía o ya era miembro
          }
        }
      } catch (error) {
        failedCount += 1;
        items.push({
          kind: 'user',
          identifier: userIssue.username,
          status: 'failed',
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return {
      repairedUsers,
      repairedGroups,
      repairedMemberships,
      failedCount,
      items,
    };
  }

  flattenKeycloakGroupsWithParent(
    groups: KeycloakGroupRepresentation[],
    parentAlfrescoGroupId?: string,
  ): Array<{
    group: KeycloakGroupRepresentation;
    parentAlfrescoGroupId?: string;
  }> {
    const result: Array<{
      group: KeycloakGroupRepresentation;
      parentAlfrescoGroupId?: string;
    }> = [];

    for (const group of groups) {
      const currentAlfId = this.resolveAlfrescoGroupId(group);
      result.push({ group, parentAlfrescoGroupId });
      if (group.subGroups && group.subGroups.length > 0) {
        result.push(
          ...this.flattenKeycloakGroupsWithParent(
            group.subGroups,
            currentAlfId,
          ),
        );
      }
    }

    return result;
  }
}
