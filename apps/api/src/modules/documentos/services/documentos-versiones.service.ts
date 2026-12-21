import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { buildUpdateAudit } from '../../../common';
import {
  AlfrescoService,
  type AlfrescoVersionList,
  type DownloadedContent,
  type UploadedFilePayload,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import type { UploadNewVersionDto } from '../dto/version-documento.dto';
import { Documento, DocumentoEstado } from '../entities/documento.entity';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosVersionesService {
  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  async download(
    id: string,
    attachment = true,
    user?: AuthenticatedUser,
  ): Promise<DownloadedContent & { fileName: string }> {
    const documento = await this.accessService.findOne(id, user);
    const content = await this.alfrescoService.downloadContent(
      documento.alfrescoNodeId,
      attachment,
    );

    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: attachment ? 'DOCUMENTO_DESCARGADO' : 'DOCUMENTO_VISUALIZADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: documento.id,
        recursoNombre: documento.titulo,
        detalle: { alfrescoNodeId: documento.alfrescoNodeId },
      });
    }

    return {
      ...content,
      fileName: content.fileName || documento.nombreArchivo,
    };
  }

  async uploadNewVersion(
    id: string,
    file: UploadedFilePayload,
    dto: UploadNewVersionDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id);
    this.accessService.assertConfidencialidadAccess(documento, user);

    if (
      (documento.estado === DocumentoEstado.ANULADO ||
        documento.estado === DocumentoEstado.ARCHIVADO) &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        `No se pueden subir nuevas versiones a un documento en estado ${documento.estado}.`,
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    const updatedNode = await this.alfrescoService.updateContent(
      documento.alfrescoNodeId,
      file.buffer,
      {
        mimeType: file.mimetype,
        majorVersion: dto.majorVersion ?? false,
        comment: dto.comment?.trim(),
        name: dto.nombreArchivo?.trim(),
      },
    );

    documento.nombreArchivo = updatedNode.name;
    documento.mimeType =
      updatedNode.content?.mimeType ||
      file.mimetype ||
      documento.mimeType;
    documento.tamanoBytes = updatedNode.content?.sizeInBytes ?? file.size;
    documento.versionLabel = extractVersionLabel(
      updatedNode.properties,
      documento.versionLabel,
    );
    if (updatedNode.path?.name) {
      documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
    }
    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_VERSIONADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: { versionLabel: saved.versionLabel, comment: dto.comment },
    });
    return saved;
  }

  async listVersions(
    id: string,
    user?: AuthenticatedUser,
  ): Promise<AlfrescoVersionList> {
    const documento = await this.accessService.findOne(id, user);
    return this.alfrescoService.listVersions(documento.alfrescoNodeId);
  }
}
