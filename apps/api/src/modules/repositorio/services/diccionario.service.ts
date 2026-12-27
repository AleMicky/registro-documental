import { Injectable } from '@nestjs/common';
import {
  AlfrescoModelsService,
  type AlfrescoDictionaryClass,
} from '../../../integrations/alfresco';

@Injectable()
export class DiccionarioService {
  constructor(private readonly modelsService: AlfrescoModelsService) {}

  listDictionaryTypes(): Promise<AlfrescoDictionaryClass[]> {
    return this.modelsService.listDictionaryTypes();
  }

  listDictionaryAspects(): Promise<AlfrescoDictionaryClass[]> {
    return this.modelsService.listDictionaryAspects();
  }
}
