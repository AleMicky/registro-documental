import { Injectable, NotFoundException } from '@nestjs/common';
import { AlfrescoNodesExtendedService } from './alfresco-nodes-extended.service';
import type { DownloadedContent } from './types/alfresco.types';

/** Rendiciones estándar de Alfresco: ≈100 px y ≈960 px. */
const SMALL_RENDITION = 'doclib';
const LARGE_RENDITION = 'imgpreview';

@Injectable()
export class AlfrescoThumbnailService {
  constructor(private readonly nodes: AlfrescoNodesExtendedService) {}

  /**
   * Alfresco genera las rendiciones bajo demanda: si aún no existe se solicita
   * y se responde 404 para que el cliente reintente en unos segundos.
   */
  async download(nodeId: string, large = false): Promise<DownloadedContent> {
    const rendition = large ? LARGE_RENDITION : SMALL_RENDITION;
    try {
      return await this.nodes.downloadRenditionContent(nodeId, rendition);
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
      // Falla si ya está en cola o el formato no admite miniatura: se ignora.
      await this.nodes
        .createRendition(nodeId, rendition)
        .catch(() => undefined);
      throw new NotFoundException('La miniatura todavía no está disponible.');
    }
  }
}
