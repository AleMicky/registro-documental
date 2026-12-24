import type { AlfrescoPerson } from '../../../integrations/alfresco';
import type {
  KeycloakGroupRepresentation,
  KeycloakUserRepresentation,
} from '../../../integrations/keycloak';

/** Solo compara campos con valor en Keycloak: Alfresco no permite vaciarlos. */
export function hasDataMismatch(
  user: KeycloakUserRepresentation,
  person: AlfrescoPerson,
): boolean {
  return (['firstName', 'lastName', 'email'] as const).some((field) => {
    const value = user[field]?.trim();
    return Boolean(value) && value !== (person[field]?.trim() ?? '');
  });
}

export function flattenGroupsWithParent(
  groups: KeycloakGroupRepresentation[],
  resolveId: (group: KeycloakGroupRepresentation) => string,
  parentAlfrescoGroupId?: string,
): Array<{
  group: KeycloakGroupRepresentation;
  parentAlfrescoGroupId?: string;
}> {
  return groups.flatMap((group) => [
    { group, parentAlfrescoGroupId },
    ...flattenGroupsWithParent(
      group.subGroups ?? [],
      resolveId,
      resolveId(group),
    ),
  ]);
}
