import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoModelsService,
  type AlfrescoCmmModel,
  type AlfrescoCmmModelDetail,
  type AlfrescoDictionaryClass,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateCmmModelDto,
  UpdateCmmModelStatusDto,
} from '../dto/modelos-cmm.dto';

@Injectable()
export class ModelosCmmService {
  constructor(
    private readonly modelsService: AlfrescoModelsService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  listModels(): Promise<AlfrescoCmmModel[]> {
    return this.modelsService.listCmmModels();
  }

  getModelDetail(modelName: string): Promise<AlfrescoCmmModelDetail> {
    return this.modelsService.getCmmModelDetail(modelName);
  }

  async createModel(
    dto: CreateCmmModelDto,
    actor = 'admin',
  ): Promise<AlfrescoCmmModel> {
    const created = await this.modelsService.createCmmModel({
      ...dto,
      author: actor,
    });
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CMM_MODELO_CREADO',
      recursoTipo: 'CMM_MODEL',
      recursoId: created.name,
      recursoNombre: `${created.namespacePrefix} (${created.name})`,
    });
    return created;
  }

  async updateModelStatus(
    modelName: string,
    dto: UpdateCmmModelStatusDto,
    actor = 'admin',
  ): Promise<AlfrescoCmmModel> {
    const updated = await this.modelsService.setCmmModelStatus(
      modelName,
      dto.status,
    );
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CMM_MODELO_ESTADO',
      recursoTipo: 'CMM_MODEL',
      recursoId: modelName,
      detalle: { status: dto.status },
    });
    return updated;
  }

  async deleteModel(modelName: string, actor = 'admin'): Promise<void> {
    await this.modelsService.deleteCmmModel(modelName);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CMM_MODELO_ELIMINADO',
      recursoTipo: 'CMM_MODEL',
      recursoId: modelName,
    });
  }

  listDictionaryTypes(): Promise<AlfrescoDictionaryClass[]> {
    return this.modelsService.listDictionaryTypes();
  }

  listDictionaryAspects(): Promise<AlfrescoDictionaryClass[]> {
    return this.modelsService.listDictionaryAspects();
  }
}
