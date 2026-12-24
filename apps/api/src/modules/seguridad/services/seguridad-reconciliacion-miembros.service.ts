import {
  type KeycloakGroupRepresentation,
  fetchAllPages,
} from '../../../integrations/keycloak';
import type {
  ReconciliacionItemResult,
  ReconciliacionMembershipIssue,
} from '../types/alfresco-sync.types';
import { SeguridadBaseService } from './seguridad-base.service';

/** Compara y repara las membresías de grupo; Keycloak es la fuente de verdad. */
export class SeguridadReconciliacionMiembrosService extends SeguridadBaseService {
  async diagnosticar(
    groups: KeycloakGroupRepresentation[],
    keycloakUsernames: Set<string>,
  ): Promise<ReconciliacionMembershipIssue[]> {
    // Grupos homónimos comparten ID en Alfresco: se unen sus miembros.
    const byAlfrescoId = new Map<string, KeycloakGroupRepresentation[]>();
    for (const group of groups) {
      const id = this.resolveAlfrescoGroupId(group);
      if (this.isAlfrescoSystemGroup(id)) continue;
      byAlfrescoId.set(id, [...(byAlfrescoId.get(id) ?? []), group]);
    }

    const issues: ReconciliacionMembershipIssue[] = [];
    for (const [alfrescoGroupId, sameId] of byAlfrescoId) {
      // Alfresco se lee primero: un alta simultánea no se confunde con un sobrante.
      const actual =
        await this.alfrescoService.listGroupPersonIds(alfrescoGroupId);
      const members = await Promise.all(
        sameId.map((group) =>
          fetchAllPages((first, max) =>
            this.keycloakAdmin.getGroupMembers(group.id, first, max),
          ),
        ),
      );
      const expected = new Map(
        members.flat().map((u) => [u.username.toLowerCase(), u.username]),
      );
      const present = new Set(actual.map((id) => id.toLowerCase()));
      const base = { alfrescoGroupId, groupName: sameId[0].name };

      for (const [key, username] of expected) {
        if (!present.has(key)) {
          issues.push({ ...base, username, issueType: 'missing_member' });
        }
      }
      for (const username of actual) {
        const key = username.toLowerCase();
        // Solo se quitan cuentas gestionadas en Keycloak.
        if (
          !expected.has(key) &&
          keycloakUsernames.has(key) &&
          !this.isAlfrescoSystemUser(key)
        ) {
          issues.push({ ...base, username, issueType: 'extra_member' });
        }
      }
    }

    return issues;
  }

  async reparar(
    issues: ReconciliacionMembershipIssue[],
  ): Promise<ReconciliacionItemResult[]> {
    const items: ReconciliacionItemResult[] = [];

    for (const issue of issues) {
      const identifier = `${issue.alfrescoGroupId}/${issue.username}`;
      const add = issue.issueType === 'missing_member';
      try {
        if (add) {
          await this.alfrescoService.addGroupMember(
            issue.alfrescoGroupId,
            issue.username,
            'PERSON',
          );
        } else {
          await this.alfrescoService.removeGroupMember(
            issue.alfrescoGroupId,
            issue.username,
          );
        }
        items.push({
          kind: 'membership',
          identifier,
          status: 'repaired',
          detail: add ? 'Miembro agregado.' : 'Miembro sobrante retirado.',
        });
      } catch (error) {
        items.push({
          kind: 'membership',
          identifier,
          status: 'failed',
          detail: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return items;
  }
}
