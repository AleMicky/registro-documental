import { Injectable, NotFoundException } from '@nestjs/common';
import { AlfrescoNodesExtendedService } from './alfresco-nodes-extended.service';
import type { DownloadedContent } from './types/alfresco.types';

/** Rendición pequeña (≈100 px) que Alfresco usa en sus listados. */
const THUMBNAIL_RENDITION = 'doclib';

@Injectable()
export class AlfrescoThumbnailService {
  constructor(private readonly nodes: AlfrescoNodesExtendedService) {}

  /**
   * Alfresco genera las rendiciones bajo demanda: si aún no existe se solicita
   * y se responde 404 para que el cliente reintente en unos segundos.
   */
  async download(nodeId: string): Promise<DownloadedContent> {
    try {
      return await this.nodes.downloadRenditionContent(
        nodeId,
        THUMBNAIL_RENDITION,
      );
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
      // Falla si ya está en cola o el formato no admite miniatura: se ignora.
      await this.nodes
        .createRendition(nodeId, THUMBNAIL_RENDITION)
        .catch(() => undefined);
      throw new NotFoundException('La miniatura todavía no está disponible.');
    }
  }
}
