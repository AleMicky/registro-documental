import { Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  AlfrescoService,
  type AlfrescoNode,
} from '../../../../integrations/alfresco';
import { AuditoriaService } from '../../../auditoria';
import { CamposDocumentoService } from '../../../catalogos/services/campos-documento.service';
import { ParametrosRepositorioService } from '../../../catalogos/services/parametros-repositorio.service';
import { CarpetaMetadatosConfig } from '../../entities/carpeta-metadatos-config.entity';
import type { CarpetaMetadatosConfigItem } from '../../types/carpeta-metadatos.types';
import {
  cleanStringList,
  toCarpetaConfigItem,
} from '../../utils/carpeta-metadatos.util';

export class CarpetaMetadatosBase {
  constructor(
    @InjectRepository(CarpetaMetadatosConfig)
    protected readonly configRepo: Repository<CarpetaMetadatosConfig>,
    protected readonly alfrescoService: AlfrescoService,
    @Optional()
    protected readonly parametrosService?: ParametrosRepositorioService,
    @Optional() protected readonly auditoriaService?: AuditoriaService,
    @Optional()
    protected readonly camposDocumentoService?: CamposDocumentoService,
  ) {}

  async getAspectoExpediente(): Promise<string> {
    return (
      (await this.parametrosService
        ?.getValor('ALFRESCO_ASPECT_PROYECTO', 'ende:fichaExpediente')
        .catch(() => 'ende:fichaExpediente')) ?? 'ende:fichaExpediente'
    );
  }

  async resolveInheritedConfig(
    node: AlfrescoNode,
  ): Promise<CarpetaMetadatosConfigItem | null> {
    const ancestorElements = [...(node.path?.elements ?? [])].reverse();
    const ancestorIds = ancestorElements.map((e) => e.id).filter(Boolean);
    if (ancestorIds.length === 0) return null;

    const configs = await this.configRepo.find({
      where: {
        alfrescoNodeId: In(ancestorIds),
        heredarASubcarpetas: true,
      },
    });
    if (configs.length === 0) return null;

    const byNodeId = new Map(configs.map((c) => [c.alfrescoNodeId, c]));
    for (const ancestor of ancestorElements) {
      const found = byNodeId.get(ancestor.id);
      if (found) {
        return toCarpetaConfigItem(
          found,
          ancestor.id,
          ancestor.name || found.nombreCarpeta,
        );
      }
    }
    return null;
  }

  async filterValidFieldKeys(keys: string[]): Promise<string[]> {
    const cleaned = cleanStringList(keys);
    if (!this.camposDocumentoService || cleaned.length === 0) return cleaned;
    const active = await this.camposDocumentoService.list(true, 'DOCUMENTO');
    if (active.length === 0) return cleaned;
    const allowed = new Set(active.map((c) => c.clave));
    return cleaned.filter((k) => allowed.has(k));
  }
}
