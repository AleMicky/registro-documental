import { Injectable } from '@nestjs/common';
import { AlfrescoHttpClient } from './alfresco-http.client';
import type {
  AlfrescoDictionaryClass,
} from './types/alfresco-extended.types';

interface ListWrapper<T> {
  list: {
    entries: Array<{ entry: T }>;
  };
}

@Injectable()
export class AlfrescoModelsService {
  constructor(private readonly http: AlfrescoHttpClient) {}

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
