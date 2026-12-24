import { ConflictException, NotFoundException } from '@nestjs/common';
import type {
  AlfrescoEnsureGroupInput,
  AlfrescoGroup,
  AlfrescoGroupList,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
  AlfrescoGroupEntry,
} from './alfresco-api.types';

export class AlfrescoGroupsApi extends AlfrescoApiBase {
  async listUserGroups(personId: string): Promise<AlfrescoGroup[]> {
    const cleanPersonId = personId.trim();
    if (!cleanPersonId) {
      return [];
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(cleanPersonId)}/groups`,
      { maxItems: 200 },
    );

    try {
      const data = await this.requestJson<
        AlfrescoListResponse<AlfrescoGroupEntry>
      >(url, { method: 'GET' });
      return data.list.entries.map((item) => ({
        id: item.entry.id,
        displayName:
          item.entry.displayName || item.entry.id.replace(/^GROUP_/, ''),
        isRoot: item.entry.isRoot,
        parentIds: item.entry.parentIds,
        zones: item.entry.zones,
      }));
    } catch (error) {
      if (error instanceof NotFoundException) {
        return [];
      }
      throw error;
    }
  }

  async listGroups(
    options: { skipCount?: number; maxItems?: number; where?: string } = {},
  ): Promise<AlfrescoGroupList> {
    const url = this.buildCoreUrl('/groups', {
      skipCount: options.skipCount ?? 0,
      maxItems: options.maxItems ?? 100,
      where: options.where,
    });

    const data = await this.requestJson<
      AlfrescoListResponse<AlfrescoGroupEntry>
    >(url, { method: 'GET' });

    return {
      items: data.list.entries.map((item) => ({
        id: item.entry.id,
        displayName:
          item.entry.displayName || item.entry.id.replace(/^GROUP_/, ''),
        isRoot: item.entry.isRoot,
        parentIds: item.entry.parentIds,
        zones: item.entry.zones,
      })),
      pagination: data.list.pagination,
    };
  }

  /** Usuarios miembros directos del grupo; vacío si el grupo no existe. */
  async listGroupPersonIds(groupIdOrName: string): Promise<string[]> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const ids: string[] = [];
    let skipCount = 0;

    for (let page = 0; page < 200; page += 1) {
      const url = this.buildCoreUrl(
        `/groups/${encodeURIComponent(groupId)}/members`,
        { skipCount, maxItems: 100, where: "(memberType='PERSON')" },
      );
      let data: AlfrescoListResponse<{ id: string }>;
      try {
        data = await this.requestJson(url, { method: 'GET' });
      } catch (error) {
        if (error instanceof NotFoundException) return [];
        throw error;
      }
      ids.push(...data.list.entries.map((item) => item.entry.id));
      if (!data.list.pagination.hasMoreItems) break;
      skipCount += data.list.entries.length;
    }

    return ids;
  }

  async ensureGroupExists(
    input: AlfrescoEnsureGroupInput,
  ): Promise<{ id: string; displayName: string; created: boolean }> {
    const displayName = input.displayName.trim();
    const groupId = this.toAlfrescoGroupId(input.id || displayName);
    const parentGroupId = input.parentGroupId
      ? this.toAlfrescoGroupId(input.parentGroupId)
      : undefined;

    let created = false;
    const getUrl = this.buildCoreUrl(`/groups/${encodeURIComponent(groupId)}`);

    try {
      await this.requestJson<AlfrescoEntryResponse<AlfrescoGroupEntry>>(
        getUrl,
        {
          method: 'GET',
        },
      );
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }

      try {
        await this.requestJson<AlfrescoEntryResponse<AlfrescoGroupEntry>>(
          this.buildCoreUrl('/groups'),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              id: groupId,
              displayName: displayName || groupId.replace(/^GROUP_/, ''),
            }),
          },
        );
        created = true;
        this.logger.log(
          `Grupo "${groupId}" (${displayName}) creado en Alfresco.`,
        );
      } catch (createError) {
        if (!(createError instanceof ConflictException)) {
          throw createError;
        }
      }
    }

    if (parentGroupId && parentGroupId !== groupId) {
      await this.addGroupMember(parentGroupId, groupId, 'GROUP');
    }

    return {
      id: groupId,
      displayName: displayName || groupId.replace(/^GROUP_/, ''),
      created,
    };
  }

  async updateGroup(
    groupIdOrName: string,
    displayName: string,
  ): Promise<{ id: string; displayName: string }> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const cleanDisplayName = displayName.trim();
    const url = this.buildCoreUrl(`/groups/${encodeURIComponent(groupId)}`);

    try {
      const data = await this.requestJson<
        AlfrescoEntryResponse<AlfrescoGroupEntry>
      >(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          displayName: cleanDisplayName,
        }),
      });

      return {
        id: data.entry.id || groupId,
        displayName: data.entry.displayName || cleanDisplayName,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        const created = await this.ensureGroupExists({
          id: groupId,
          displayName: cleanDisplayName,
        });
        return { id: created.id, displayName: created.displayName };
      }
      throw error;
    }
  }

  async deleteGroup(groupIdOrName: string, cascade = true): Promise<void> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const url = this.buildCoreUrl(`/groups/${encodeURIComponent(groupId)}`, {
      cascade,
    });

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async addGroupMember(
    groupIdOrName: string,
    memberId: string,
    memberType: 'PERSON' | 'GROUP' = 'PERSON',
  ): Promise<void> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const cleanMemberId =
      memberType === 'GROUP'
        ? this.toAlfrescoGroupId(memberId)
        : memberId.trim();

    if (!cleanMemberId) return;

    const url = this.buildCoreUrl(
      `/groups/${encodeURIComponent(groupId)}/members`,
    );

    try {
      await this.requestJson<AlfrescoEntryResponse<{ id: string }>>(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: cleanMemberId,
          memberType,
        }),
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        return;
      }
      throw error;
    }
  }

  async removeGroupMember(
    groupIdOrName: string,
    memberId: string,
  ): Promise<void> {
    const groupId = this.toAlfrescoGroupId(groupIdOrName);
    const cleanMemberId = memberId.trim();
    if (!cleanMemberId) return;

    const url = this.buildCoreUrl(
      `/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(cleanMemberId)}`,
    );

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }
}
