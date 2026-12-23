import type {
  AlfrescoSiteGroupMember,
  AlfrescoSitePersonMember,
  AlfrescoSiteRole,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import {
  AlfrescoEntryResponse,
  AlfrescoListResponse,
  AlfrescoSiteGroupMemberEntry,
  AlfrescoSitePersonMemberEntry,
} from './alfresco-api.types';

export class AlfrescoSiteMembersApi extends AlfrescoApiBase {
  async listSiteGroupMembers(
    siteId: string,
  ): Promise<AlfrescoSiteGroupMember[]> {
    const cleanId = siteId.trim();
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanId)}/group-members`,
      { maxItems: 200 },
    );

    const data = await this.requestJson<
      AlfrescoListResponse<AlfrescoSiteGroupMemberEntry>
    >(url, { method: 'GET' });

    return data.list.entries
      .map((item) => {
        const entry = item.entry;
        const id = entry.group?.id || entry.id;
        return {
          id,
          displayName: entry.group?.displayName || id.replace(/^GROUP_/, ''),
          role: entry.role,
        };
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  }

  async addSiteGroupMember(
    siteId: string,
    groupId: string,
    role: AlfrescoSiteRole,
  ): Promise<AlfrescoSiteGroupMember> {
    const cleanSiteId = siteId.trim();
    const normalizedGroupId = this.toAlfrescoGroupId(groupId);
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanSiteId)}/group-members`,
    );

    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSiteGroupMemberEntry>
    >(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: normalizedGroupId, role }),
    });

    const entry = data.entry;
    const id = entry.group?.id || entry.id || normalizedGroupId;
    return {
      id,
      displayName: entry.group?.displayName || id.replace(/^GROUP_/, ''),
      role: entry.role || role,
    };
  }

  async updateSiteGroupMemberRole(
    siteId: string,
    groupId: string,
    role: AlfrescoSiteRole,
  ): Promise<AlfrescoSiteGroupMember> {
    const cleanSiteId = siteId.trim();
    const normalizedGroupId = this.toAlfrescoGroupId(groupId);
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanSiteId)}/group-members/${encodeURIComponent(normalizedGroupId)}`,
    );

    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSiteGroupMemberEntry>
    >(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });

    const entry = data.entry;
    const id = entry.group?.id || entry.id || normalizedGroupId;
    return {
      id,
      displayName: entry.group?.displayName || id.replace(/^GROUP_/, ''),
      role: entry.role || role,
    };
  }

  async removeSiteGroupMember(siteId: string, groupId: string): Promise<void> {
    const cleanSiteId = siteId.trim();
    const normalizedGroupId = this.toAlfrescoGroupId(groupId);
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanSiteId)}/group-members/${encodeURIComponent(normalizedGroupId)}`,
    );

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: { Authorization: this.authHeader },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }

  async listSiteMembers(siteId: string): Promise<AlfrescoSitePersonMember[]> {
    const cleanId = siteId.trim();
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanId)}/members`,
      { maxItems: 200 },
    );

    const data = await this.requestJson<
      AlfrescoListResponse<AlfrescoSitePersonMemberEntry>
    >(url, { method: 'GET' });

    return data.list.entries
      .map((item) => {
        const entry = item.entry;
        const id = entry.person?.id || entry.id;
        const fullName = [entry.person?.firstName, entry.person?.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();

        return {
          id,
          displayName: entry.person?.displayName || fullName || id,
          firstName: entry.person?.firstName,
          lastName: entry.person?.lastName,
          email: entry.person?.email,
          enabled: entry.person?.enabled,
          role: entry.role,
        };
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  }

  async addSiteMember(
    siteId: string,
    personId: string,
    role: AlfrescoSiteRole,
  ): Promise<AlfrescoSitePersonMember> {
    const cleanSiteId = siteId.trim();
    const cleanPersonId = personId.trim();
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanSiteId)}/members`,
    );

    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSitePersonMemberEntry>
    >(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: cleanPersonId, role }),
    });

    const entry = data.entry;
    const id = entry.person?.id || entry.id || cleanPersonId;
    const fullName = [entry.person?.firstName, entry.person?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      id,
      displayName: entry.person?.displayName || fullName || id,
      firstName: entry.person?.firstName,
      lastName: entry.person?.lastName,
      email: entry.person?.email,
      enabled: entry.person?.enabled,
      role: entry.role || role,
    };
  }

  async updateSiteMemberRole(
    siteId: string,
    personId: string,
    role: AlfrescoSiteRole,
  ): Promise<AlfrescoSitePersonMember> {
    const cleanSiteId = siteId.trim();
    const cleanPersonId = personId.trim();
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanSiteId)}/members/${encodeURIComponent(cleanPersonId)}`,
    );

    const data = await this.requestJson<
      AlfrescoEntryResponse<AlfrescoSitePersonMemberEntry>
    >(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });

    const entry = data.entry;
    const id = entry.person?.id || entry.id || cleanPersonId;
    const fullName = [entry.person?.firstName, entry.person?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      id,
      displayName: entry.person?.displayName || fullName || id,
      firstName: entry.person?.firstName,
      lastName: entry.person?.lastName,
      email: entry.person?.email,
      enabled: entry.person?.enabled,
      role: entry.role || role,
    };
  }

  async removeSiteMember(siteId: string, personId: string): Promise<void> {
    const cleanSiteId = siteId.trim();
    const cleanPersonId = personId.trim();
    const url = this.buildCoreUrl(
      `/sites/${encodeURIComponent(cleanSiteId)}/members/${encodeURIComponent(cleanPersonId)}`,
    );

    const response = await this.executeFetch(url, {
      method: 'DELETE',
      headers: { Authorization: this.authHeader },
    });

    if (response.status === 404) {
      return;
    }

    if (!response.ok) {
      await this.throwMappedError(response);
    }
  }
}
