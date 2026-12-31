import { createWriteStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { RestaurarVersionDto } from '../dto/version-documento.dto';
import type { Documento } from '../entities/documento.entity';
import { DocumentosAccessService } from './documentos-access.service';
import { DocumentosVersionesService } from './documentos-versiones.service';

@Injectable()
export class DocumentosRestauracionService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    private readonly versionesService: DocumentosVersionesService,
  ) {}

  /**
   * Sube el contenido de una versión anterior como versión nueva. No usa el
   * `revert` de Alfresco porque este no actualiza la revisión ni la aprobación
   * del documento, y además repone los metadatos antiguos del nodo.
   */
  async restaurar(
    id: string,
    versionId: string,
    dto: RestaurarVersionDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id, user);
    const nodeId = documento.alfrescoNodeId;
    // Alfresco devuelve primero la versión más reciente.
    const { items } = await this.alfrescoService.listVersions(nodeId);
    const version = items.find((item) => item.id === versionId);
    if (!version) {
      throw new NotFoundException(
        `El documento no tiene la versión ${versionId}.`,
      );
    }
    if (version === items[0]) {
      throw new BadRequestException(
        `La versión ${versionId} ya es la versión actual.`,
      );
    }

    const carpeta = await mkdtemp(join(tmpdir(), 'restaurar-version-'));
    try {
      const path = join(carpeta, 'contenido');
      const contenido = await this.alfrescoService.downloadVersionContent(
        nodeId,
        versionId,
      );
      await pipeline(contenido.stream, createWriteStream(path));

      return await this.versionesService.uploadNewVersion(
        id,
        {
          originalname: version.name,
          mimetype: version.content?.mimeType ?? contenido.contentType,
          size: version.content?.sizeInBytes ?? contenido.contentLength ?? 0,
          path,
        },
        { comment: `Restaurada desde la versión ${versionId}: ${dto.motivo}` },
        user,
      );
    } finally {
      await rm(carpeta, { recursive: true, force: true });
    }
  }
}
