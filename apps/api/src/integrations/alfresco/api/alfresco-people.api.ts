import { randomBytes } from 'node:crypto';
import { ConflictException, NotFoundException } from '@nestjs/common';
import type {
  AlfrescoPerson,
  AlfrescoPersonList,
  AlfrescoSyncUserInput,
  AlfrescoUpdateUserInput,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
} from './alfresco-api.types';

export class AlfrescoPeopleApi extends AlfrescoApiBase {
  async listPeople(
    options: { skipCount?: number; maxItems?: number } = {},
  ): Promise<AlfrescoPersonList> {
    const url = this.buildCoreUrl('/people', {
      skipCount: options.skipCount ?? 0,
      maxItems: options.maxItems ?? 100,
    });

    const data = await this.requestJson<AlfrescoListResponse<AlfrescoPerson>>(
      url,
      { method: 'GET' },
    );

    return {
      items: data.list.entries.map((item) => item.entry),
      pagination: data.list.pagination,
    };
  }

  async listAllPeople(pageSize = 100): Promise<AlfrescoPerson[]> {
    const results: AlfrescoPerson[] = [];
    let skipCount = 0;

    for (let page = 0; page < 200; page += 1) {
      const response = await this.listPeople({
        skipCount,
        maxItems: pageSize,
      });
      results.push(...response.items);

      if (!response.pagination.hasMoreItems || response.items.length === 0) {
        break;
      }
      skipCount += response.items.length;
    }

    return results;
  }

  async getPerson(personId: string): Promise<AlfrescoPerson> {
    const username = personId.trim();
    const url = this.buildCoreUrl(`/people/${encodeURIComponent(username)}`);
    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoPerson>>(
      url,
      { method: 'GET' },
    );
    return data.entry;
  }

  async ensureUserExists(
    user: AlfrescoSyncUserInput,
  ): Promise<{ personId: string; created: boolean }> {
    const username = user.username.trim();
    if (!username) {
      return { personId: '', created: false };
    }

    const personUrl = this.buildCoreUrl(
      `/people/${encodeURIComponent(username)}`,
    );

    try {
      const existing = await this.requestJson<
        AlfrescoEntryResponse<{ id: string }>
      >(personUrl, { method: 'GET' });
      return { personId: existing.entry.id || username, created: false };
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
    }

    const split = this.splitDisplayName(user.name, username);
    const firstName = user.firstName?.trim() || split.firstName;
    const lastName =
      user.lastName !== undefined ? user.lastName.trim() : split.lastName;
    const email = user.email?.trim() || `${username}@endeandina.local`;
    const password =
      user.password?.trim() || randomBytes(24).toString('base64url');

    const createBody: Record<string, unknown> = {
      id: username,
      firstName,
      email,
      password,
      enabled: user.enabled ?? true,
    };
    if (lastName) {
      createBody.lastName = lastName;
    }

    try {
      const created = await this.requestJson<
        AlfrescoEntryResponse<{ id: string }>
      >(this.buildCoreUrl('/people'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(createBody),
      });

      this.logger.log(
        `Usuario "${username}" aprovisionado automáticamente en Alfresco desde Keycloak.`,
      );
      return { personId: created.entry.id || username, created: true };
    } catch (error) {
      if (error instanceof ConflictException) {
        return { personId: username, created: false };
      }
      throw error;
    }
  }

  async updateUser(
    username: string,
    params: AlfrescoUpdateUserInput,
  ): Promise<{ personId: string; updated: boolean; created: boolean }> {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      return { personId: '', updated: false, created: false };
    }

    const body: Record<string, unknown> = {};
    if (params.firstName !== undefined) {
      body.firstName = params.firstName.trim() || cleanUsername;
    }
    if (params.lastName !== undefined) {
      body.lastName = params.lastName.trim();
    }
    if (params.email !== undefined) {
      body.email = params.email.trim() || `${cleanUsername}@endeandina.local`;
    }
    if (params.enabled !== undefined) {
      body.enabled = params.enabled;
    }
    if (params.password !== undefined && params.password.trim()) {
      body.password = params.password;
    }

    if (Object.keys(body).length === 0) {
      return { personId: cleanUsername, updated: false, created: false };
    }

    const url = this.buildCoreUrl(
      `/people/${encodeURIComponent(cleanUsername)}`,
    );

    try {
      const data = await this.requestJson<
        AlfrescoEntryResponse<AlfrescoPerson>
      >(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      return {
        personId: data.entry.id || cleanUsername,
        updated: true,
        created: false,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        if (params.createIfMissing !== false && params.enabled !== false) {
          const ensured = await this.ensureUserExists({
            username: cleanUsername,
            firstName: params.firstName,
            lastName: params.lastName,
            name: params.name,
            email: params.email,
            enabled: params.enabled ?? true,
            password: params.password,
          });
          return {
            personId: ensured.personId,
            updated: !ensured.created,
            created: ensured.created,
          };
        }
        return { personId: cleanUsername, updated: false, created: false };
      }
      throw error;
    }
  }

  async deactivateUser(
    username: string,
  ): Promise<{ personId: string; deactivated: boolean }> {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      return { personId: '', deactivated: false };
    }

    const result = await this.updateUser(cleanUsername, {
      enabled: false,
      createIfMissing: false,
    });

    if (result.updated) {
      this.logger.log(
        `Usuario "${cleanUsername}" deshabilitado (baja) en Alfresco.`,
      );
    }

    return {
      personId: cleanUsername,
      deactivated: result.updated,
    };
  }

  splitDisplayName(
    fullName: string | undefined,
    fallback: string,
  ): { firstName: string; lastName?: string } {
    const cleaned = fullName?.trim();
    if (!cleaned) {
      return { firstName: fallback };
    }

    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return { firstName: parts[0] };
    }

    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(' '),
    };
  }
}
