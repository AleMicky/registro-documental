import { BadRequestException } from '@nestjs/common';
import type {
  CarpetaMetadatosConfigItem,
  CarpetaMetadatosDetalle,
} from '../../types/carpeta-metadatos.types';
import {
  toAlfrescoMetadatos,
  toCarpetaConfigItem,
} from '../../utils/carpeta-metadatos.util';
import { CarpetaMetadatosBase } from './carpeta-metadatos.base';

export class CarpetaMetadatosConsultas extends CarpetaMetadatosBase {
  async getDetalle(nodeId: string): Promise<CarpetaMetadatosDetalle> {
    const node = await this.alfrescoService.getNode(nodeId);
    if (!node.isFolder) {
      throw new BadRequestException(
        'El nodo seleccionado no corresponde a una carpeta en Alfresco.',
      );
    }

    const aspectoExpediente = await this.getAspectoExpediente();
    const direct = await this.configRepo.findOne({
      where: { alfrescoNodeId: node.id },
    });

    const directItem = direct ? toCarpetaConfigItem(direct, null, null) : null;
    const effectiveConfig =
      directItem ?? (await this.resolveInheritedConfig(node));

    return {
      alfresco: toAlfrescoMetadatos(node, aspectoExpediente),
      config: directItem,
      effectiveConfig,
    };
  }

  /** Claves que piden los formularios de cada sitio (biblioteca y carpetas). */
  async listCamposVisiblesPorSitio(): Promise<Record<string, string[]>> {
    const porSitio: Record<string, string[]> = {};
    for (const config of await this.configRepo.find()) {
      const sitio = /\/Sites\/([^/]+)/.exec(config.alfrescoPath ?? '')?.[1];
      if (!sitio) continue;
      porSitio[sitio] = [
        ...new Set([...(porSitio[sitio] ?? []), ...(config.camposVisibles ?? [])]),
      ];
    }
    return porSitio;
  }

  async getEffectiveConfig(
    nodeId: string,
  ): Promise<CarpetaMetadatosConfigItem | null> {
    const direct = await this.configRepo.findOne({
      where: { alfrescoNodeId: nodeId },
    });
    if (direct) return toCarpetaConfigItem(direct, null, null);

    try {
      const node = await this.alfrescoService.getNode(nodeId);
      if (node.id !== nodeId) {
        const byResolvedId = await this.configRepo.findOne({
          where: { alfrescoNodeId: node.id },
        });
        if (byResolvedId) return toCarpetaConfigItem(byResolvedId, null, null);
      }
      return this.resolveInheritedConfig(node);
    } catch {
      return null;
    }
  }
}
