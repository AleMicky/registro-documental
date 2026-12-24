import { BadGatewayException } from '@nestjs/common';
import type {
  CreateKeycloakGroupParams,
  KeycloakGroupRepresentation,
  KeycloakRoleRepresentation,
  KeycloakUserRepresentation,
  ListKeycloakGroupsParams,
} from '../types/keycloak-admin.types';
import { fetchAllPages } from './fetch-all-pages';
import { KeycloakApiBase } from './keycloak-api.base';

export class KeycloakGroupsApi extends KeycloakApiBase {
  // ==================== GRUPOS ====================

  async listGroups(
    params: ListKeycloakGroupsParams = {},
  ): Promise<KeycloakGroupRepresentation[]> {
    const query = new URLSearchParams({
      briefRepresentation: 'false',
    });

    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (typeof params.first === 'number') {
      query.set('first', String(Math.max(0, params.first)));
    }
    if (typeof params.max === 'number') {
      query.set('max', String(Math.max(1, params.max)));
    }

    const groups = await this.requestJson<KeycloakGroupRepresentation[]>(
      `/groups?${query.toString()}`,
      { method: 'GET' },
    );

    return Promise.all(groups.map((group) => this.hydrateSubGroups(group)));
  }

  async getGroupById(groupId: string): Promise<KeycloakGroupRepresentation> {
    const group = await this.requestJson<KeycloakGroupRepresentation>(
      `/groups/${encodeURIComponent(groupId)}`,
      { method: 'GET' },
    );
    return this.hydrateSubGroups(group);
  }

  async getGroupChildren(
    groupId: string,
  ): Promise<KeycloakGroupRepresentation[]> {
    return fetchAllPages((first, max) =>
      this.requestJson<KeycloakGroupRepresentation[]>(
        `/groups/${encodeURIComponent(groupId)}/children?briefRepresentation=false&first=${first}&max=${max}`,
        { method: 'GET' },
      ),
    );
  }

  async createGroup(
    params: CreateKeycloakGroupParams,
  ): Promise<KeycloakGroupRepresentation> {
    const name = params.name.trim();
    const path = params.parentId
      ? `/groups/${encodeURIComponent(params.parentId)}/children`
      : '/groups';

    const body: Record<string, unknown> = { name };
    if (params.attributes && Object.keys(params.attributes).length > 0) {
      body.attributes = params.attributes;
    }

    const response = await this.requestRaw(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    let createdId = this.extractIdFromLocation(
      response.headers.get('location'),
    );

    if (!createdId) {
      const parsed = (await response.json().catch(() => null)) as {
        id?: string;
      } | null;
      if (parsed?.id) {
        createdId = parsed.id;
      }
    }

    if (createdId) {
      return this.getGroupById(createdId);
    }

    const groups = params.parentId
      ? await this.getGroupChildren(params.parentId)
      : await this.listGroups({ search: name });

    const match = groups.find(
      (g) => g.name.toLowerCase() === name.toLowerCase(),
    );
    if (!match) {
      throw new BadGatewayException(
        'El grupo fue creado en Keycloak pero no se pudo recuperar su identificador.',
      );
    }

    return match;
  }

  async updateGroup(
    groupId: string,
    name: string,
    attributes?: Record<string, string[]>,
  ): Promise<KeycloakGroupRepresentation> {
    const current = await this.getGroupById(groupId);
    const mergedAttributes = attributes ?? current.attributes;
    const payload: Record<string, unknown> = { name: name.trim() };

    if (mergedAttributes && Object.keys(mergedAttributes).length > 0) {
      payload.attributes = mergedAttributes;
    }

    await this.requestVoid(`/groups/${encodeURIComponent(groupId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    return this.getGroupById(groupId);
  }

  async deleteGroup(groupId: string): Promise<void> {
    await this.requestVoid(`/groups/${encodeURIComponent(groupId)}`, {
      method: 'DELETE',
    });
  }

  async getGroupMembers(
    groupId: string,
    first = 0,
    max = 100,
  ): Promise<KeycloakUserRepresentation[]> {
    const query = new URLSearchParams({
      first: String(Math.max(0, first)),
      max: String(Math.max(1, max)),
    });

    return this.requestJson<KeycloakUserRepresentation[]>(
      `/groups/${encodeURIComponent(groupId)}/members?${query.toString()}`,
      { method: 'GET' },
    );
  }

  async getGroupRealmRoles(
    groupId: string,
  ): Promise<KeycloakRoleRepresentation[]> {
    return this.requestJson<KeycloakRoleRepresentation[]>(
      `/groups/${encodeURIComponent(groupId)}/role-mappings/realm`,
      { method: 'GET' },
    );
  }

  async addGroupRealmRoles(
    groupId: string,
    roles: Pick<KeycloakRoleRepresentation, 'id' | 'name'>[],
  ): Promise<void> {
    if (roles.length === 0) return;

    await this.requestVoid(
      `/groups/${encodeURIComponent(groupId)}/role-mappings/realm`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      },
    );
  }

  async removeGroupRealmRoles(
    groupId: string,
    roles: Pick<KeycloakRoleRepresentation, 'id' | 'name'>[],
  ): Promise<void> {
    if (roles.length === 0) return;

    await this.requestVoid(
      `/groups/${encodeURIComponent(groupId)}/role-mappings/realm`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      },
    );
  }

  // ==================== INTERNO: AUTH & HTTP ====================

  private async hydrateSubGroups(
    group: KeycloakGroupRepresentation,
    depth = 0,
  ): Promise<KeycloakGroupRepresentation> {
    if (depth >= 5) {
      return { ...group, subGroups: group.subGroups ?? [] };
    }

    let children = group.subGroups ?? [];
    if (children.length === 0 && (group.subGroupCount ?? 0) > 0) {
      try {
        children = await this.getGroupChildren(group.id);
      } catch {
        children = [];
      }
    }

    const hydratedChildren = await Promise.all(
      children.map((child) =>
        this.hydrateSubGroups(
          { ...child, parentId: child.parentId ?? group.id },
          depth + 1,
        ),
      ),
    );

    return {
      ...group,
      subGroups: hydratedChildren,
      subGroupCount: hydratedChildren.length,
    };
  }
}
