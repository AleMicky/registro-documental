import { Injectable } from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';
import type {
  AlfrescoCmmClass,
  AlfrescoCmmModel,
  AlfrescoCmmModelDetail,
  AlfrescoDictionaryClass,
} from './types/alfresco-extended.types';

interface EntryWrapper<T> {
  entry: T;
}

interface ListWrapper<T> {
  list: {
    entries: Array<{ entry: T }>;
  };
}

@Injectable()
export class AlfrescoModelsService {
  constructor(private readonly http: AlfrescoHttpClient) {}

  async listCmmModels(): Promise<AlfrescoCmmModel[]> {
    const url = this.http.buildUrl(this.http.cmmApiBaseUrl, '', {
      maxItems: 100,
    });
    const res = await this.http.requestJson<ListWrapper<AlfrescoCmmModel>>(url);
    return (res.list?.entries ?? []).map((e) => e.entry);
  }

  async getCmmModelDetail(modelName: string): Promise<AlfrescoCmmModelDetail> {
    const encoded = encodeURIComponent(modelName);
    const [modelRes, typesRes, aspectsRes] = await Promise.all([
      this.http.requestJson<EntryWrapper<AlfrescoCmmModel>>(
        this.http.buildUrl(this.http.cmmApiBaseUrl, `/${encoded}`),
      ),
      this.http.requestJson<ListWrapper<AlfrescoCmmClass>>(
        this.http.buildUrl(this.http.cmmApiBaseUrl, `/${encoded}/types`, {
          maxItems: 100,
        }),
      ),
      this.http.requestJson<ListWrapper<AlfrescoCmmClass>>(
        this.http.buildUrl(this.http.cmmApiBaseUrl, `/${encoded}/aspects`, {
          maxItems: 100,
        }),
      ),
    ]);

    return {
      ...modelRes.entry,
      types: (typesRes.list?.entries ?? []).map((e) => ({
        ...e.entry,
        properties: e.entry.properties ?? [],
      })),
      aspects: (aspectsRes.list?.entries ?? []).map((e) => ({
        ...e.entry,
        properties: e.entry.properties ?? [],
      })),
    };
  }

  async createCmmModel(params: {
    name: string;
    namespaceUri: string;
    namespacePrefix: string;
    description?: string;
    author?: string;
  }): Promise<AlfrescoCmmModel> {
    const url = this.http.buildUrl(this.http.cmmApiBaseUrl, '');
    const res = await this.http.requestJson<EntryWrapper<AlfrescoCmmModel>>(
      url,
      {
        method: 'POST',
        body: JSON.stringify({
          name: params.name.trim(),
          namespaceUri: params.namespaceUri.trim(),
          namespacePrefix: params.namespacePrefix.trim(),
          description: params.description?.trim() || undefined,
          author: params.author?.trim() || undefined,
          status: 'DRAFT',
        }),
      },
    );
    return res.entry;
  }

  async setCmmModelStatus(
    modelName: string,
    status: 'ACTIVE' | 'DRAFT',
  ): Promise<AlfrescoCmmModel> {
    const url = this.http.buildUrl(
      this.http.cmmApiBaseUrl,
      `/${encodeURIComponent(modelName)}`,
      { select: 'status' },
    );
    const res = await this.http.requestJson<EntryWrapper<AlfrescoCmmModel>>(
      url,
      {
        method: 'PUT',
        body: JSON.stringify({ status }),
      },
    );
    return res.entry;
  }

  async deleteCmmModel(modelName: string): Promise<void> {
    const url = this.http.buildUrl(
      this.http.cmmApiBaseUrl,
      `/${encodeURIComponent(modelName)}`,
    );
    await this.http.requestVoid(url, { method: 'DELETE' });
  }

  async listDictionaryTypes(
    maxItems = 200,
  ): Promise<AlfrescoDictionaryClass[]> {
    const url = this.http.buildUrl(this.http.coreApiBaseUrl, '/types', {
      maxItems,
      include: 'properties',
    });
    const res =
      await this.http.requestJson<ListWrapper<AlfrescoDictionaryClass>>(url);
    return (res.list?.entries ?? []).map((e) => ({
      ...e.entry,
      properties: e.entry.properties ?? [],
    }));
  }

  async listDictionaryAspects(
    maxItems = 200,
  ): Promise<AlfrescoDictionaryClass[]> {
    const url = this.http.buildUrl(this.http.coreApiBaseUrl, '/aspects', {
      maxItems,
      include: 'properties',
    });
    const res =
      await this.http.requestJson<ListWrapper<AlfrescoDictionaryClass>>(url);
    return (res.list?.entries ?? []).map((e) => ({
      ...e.entry,
      properties: e.entry.properties ?? [],
    }));
  }
}
