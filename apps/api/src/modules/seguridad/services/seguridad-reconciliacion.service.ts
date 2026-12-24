import { type AlfrescoPerson } from '../../../integrations/alfresco';
import { fetchAllPages } from '../../../integrations/keycloak';
import type {
  ReconciliacionEjecutarResult,
  ReconciliacionGroupIssue,
  ReconciliacionItemResult,
  ReconciliacionPreviewResponse,
  ReconciliacionUserIssue,
} from '../types/alfresco-sync.types';
import {
  flattenGroupsWithParent,
  hasDataMismatch,
} from './seguridad-reconciliacion.util';
import { SeguridadBaseService } from './seguridad-base.service';
import { SeguridadReconciliacionMiembrosService } from './seguridad-reconciliacion-miembros.service';

export interface ReconciliacionOptions {
  /** Retirar de Alfresco los miembros que ya no están en el grupo de Keycloak. */
  quitarSobrantes: boolean;
}

export class SeguridadReconciliacionService extends SeguridadBaseService {
  // ==================== RECONCILIACIÓN KEYCLOAK ↔ ALFRESCO ====================

  private cola: Promise<unknown> = Promise.resolve();

  async getReconciliacion(): Promise<ReconciliacionPreviewResponse> {
    const [kcUsers, kcGroupsTree, alfPeople, alfGroups] = await Promise.all([
      this.keycloakAdmin.listAllUsers(100),
      fetchAllPages((first, max) =>
        this.keycloakAdmin.listGroups({ first, max }),
      ),
      this.alfrescoService.listAllPeople(100),
      this.listAllAlfrescoGroups(),
    ]);

    const alfPeopleByLower = new Map<string, AlfrescoPerson>(
      alfPeople.map((person) => [person.id.toLowerCase(), person]),
    );
    const alfGroupNames = new Map(
      alfGroups.map((group) => [group.id, group.displayName]),
    );

    const userIssues: ReconciliacionUserIssue[] = [];
    for (const user of kcUsers) {
      const username = user.username?.trim();
      // Las cuentas de sistema de Alfresco nunca se modifican desde aquí.
      if (!username || this.isAlfrescoSystemUser(username)) continue;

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
      } else if (hasDataMismatch(user, alf)) {
        userIssues.push({
          keycloakUserId: user.id,
          username,
          fullName,
          email: user.email ?? '',
          keycloakEnabled: Boolean(user.enabled),
          alfrescoEnabled: alf.enabled !== false,
          issueType: 'data_mismatch',
        });
      }
    }

    const flatKcGroups = flattenGroupsWithParent(kcGroupsTree, (group) =>
      this.resolveAlfrescoGroupId(group),
    );
    const groupIssues: ReconciliacionGroupIssue[] = [];

    for (const item of flatKcGroups) {
      const alfGroupId = this.resolveAlfrescoGroupId(item.group);
      const alfName = alfGroupNames.get(alfGroupId);
      if (alfName === item.group.name) continue;
      groupIssues.push({
        keycloakGroupId: item.group.id,
        name: item.group.name,
        path: item.group.path,
        alfrescoGroupId: alfGroupId,
        parentAlfrescoGroupId: item.parentAlfrescoGroupId,
        issueType:
          alfName === undefined ? 'missing_in_alfresco' : 'name_mismatch',
      });
    }

    const membershipIssues = await this.miembros().diagnosticar(
      flatKcGroups.map((item) => item.group),
      new Set(kcUsers.map((user) => user.username.toLowerCase())),
    );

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
        alfrescoGroups: alfGroups.length,
        usersMissingInAlfresco,
        usersStatusMismatch,
        groupsMissingInAlfresco: groupIssues.filter(
          (i) => i.issueType === 'missing_in_alfresco',
        ).length,
        usersDataMismatch: userIssues.filter(
          (i) => i.issueType === 'data_mismatch',
        ).length,
        groupsNameMismatch: groupIssues.filter(
          (i) => i.issueType === 'name_mismatch',
        ).length,
        membershipMismatches: membershipIssues.length,
        isInSync:
          userIssues.length === 0 &&
          groupIssues.length === 0 &&
          membershipIssues.length === 0,
      },
      userIssues,
      groupIssues,
      membershipIssues,
    };
  }

  /** Las ejecuciones manual y programada nunca se solapan. */
  ejecutarReconciliacion(
    options: ReconciliacionOptions = { quitarSobrantes: true },
  ): Promise<ReconciliacionEjecutarResult> {
    const run = this.cola.then(() => this.reconciliar(options));
    this.cola = run.catch(() => undefined);
    return run;
  }

  private async reconciliar(
    options: ReconciliacionOptions,
  ): Promise<ReconciliacionEjecutarResult> {
    const preview = await this.getReconciliacion();
    const items: ReconciliacionItemResult[] = [];
    let repairedUsers = 0;
    let repairedGroups = 0;
    let failedCount = 0;

    // 1. Reparar grupos faltantes en Alfresco (orden padre -> hijo)
    for (const groupIssue of preview.groupIssues) {
      try {
        if (groupIssue.issueType === 'name_mismatch') {
          await this.alfrescoService.updateGroup(
            groupIssue.alfrescoGroupId,
            groupIssue.name,
          );
        }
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
          detail: `Grupo "${groupIssue.name}" sincronizado en Alfresco.`,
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
        } else if (userIssue.issueType === 'status_mismatch') {
          await this.alfrescoService.updateUser(userIssue.username, {
            enabled: userIssue.keycloakEnabled,
            createIfMissing: false,
          });
        } else {
          const user = await this.keycloakAdmin.getUserById(
            userIssue.keycloakUserId,
          );
          await this.alfrescoService.updateUser(userIssue.username, {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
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
              : 'Usuario actualizado en Alfresco.',
        });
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

    // 3. Membresías, una vez que existen usuarios y grupos
    const memberships = await this.miembros().reparar(
      preview.membershipIssues.filter(
        (issue) =>
          options.quitarSobrantes || issue.issueType === 'missing_member',
      ),
    );
    items.push(...memberships);
    const repairedMemberships = memberships.filter(
      (item) => item.status === 'repaired',
    ).length;
    failedCount += memberships.length - repairedMemberships;

    return {
      repairedUsers,
      repairedGroups,
      repairedMemberships,
      failedCount,
      items,
    };
  }

  private miembros(): SeguridadReconciliacionMiembrosService {
    return new SeguridadReconciliacionMiembrosService(
      this.keycloakAdmin,
      this.alfrescoService,
    );
  }

  private listAllAlfrescoGroups() {
    return fetchAllPages(async (skipCount, maxItems) => {
      const page = await this.alfrescoService.listGroups({
        skipCount,
        maxItems,
      });
      return page.items;
    });
  }
}
