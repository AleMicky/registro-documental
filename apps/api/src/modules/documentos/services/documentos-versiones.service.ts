import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { buildCreateAudit, buildUpdateAudit } from '../../../common';
import {
  AlfrescoService,
  type AlfrescoVersionList,
  type DownloadedContent,
  type UploadedFilePayload,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { PermisosGranularesService } from '../../seguridad/services/permisos-granulares.service';
import type { UploadNewVersionDto } from '../dto/version-documento.dto';
import { DocumentoRevision } from '../entities/documento-revision.entity';
import { Documento, DocumentoEstado } from '../entities/documento.entity';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { CodificacionService } from './codificacion.service';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosVersionesService {
  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional()
    @InjectRepository(DocumentoRevision)
    private readonly revisionRepo?: Repository<DocumentoRevision>,
    @Optional() private readonly codificacionService?: CodificacionService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
    @Optional()
    private readonly alfrescoSyncService?: AlfrescoMetadatosSyncService,
    @Optional()
    private readonly permisosService?: PermisosGranularesService,
  ) {}

  async download(
    id: string,
    attachment = true,
    user?: AuthenticatedUser,
  ): Promise<DownloadedContent & { fileName: string }> {
    if (user && this.permisosService) {
      await this.permisosService.assertPermiso(
        user,
        attachment ? 'DESCARGAR' : 'CONSULTAR',
      );
    }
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

    const revPrefijo =
      (await this.parametrosService
        ?.getValor('REVISION_PREFIJO', 'RV')
        .catch(() => 'RV')) ?? 'RV';
    const revDigitos =
      (await this.parametrosService
        ?.getNumero('REVISION_DIGITOS', 2)
        .catch(() => 2)) ?? 2;

    const currentRev =
      documento.revision || `${revPrefijo}${'0'.repeat(revDigitos)}`;
    const nextRev = this.codificacionService
      ? this.codificacionService.nextRevision(currentRev, revPrefijo, revDigitos)
      : `${revPrefijo}${String(Number.parseInt(currentRev.slice(revPrefijo.length), 10) + 1 || 1).padStart(revDigitos, '0')}`;

    const nextName =
      dto.nombreArchivo?.trim() ||
      (documento.codigoBase && this.codificacionService
        ? this.codificacionService.normalizarNombreArchivo(
            documento.codigoBase,
            nextRev,
            file.originalname,
          )
        : undefined);

    const updatedNode = await this.alfrescoService.updateContent(
      documento.alfrescoNodeId,
      file.buffer,
      {
        mimeType: file.mimetype,
        majorVersion: dto.majorVersion ?? false,
        comment: dto.comment?.trim(),
        name: nextName,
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
    documento.revision = nextRev;
    if (documento.codigoBase) {
      documento.codigo = `${documento.codigoBase}-${nextRev}`;
    }
    if (updatedNode.path?.name) {
      documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
    }
    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);

    if (this.revisionRepo) {
      await this.revisionRepo.save(
        this.revisionRepo.create({
          documentoId: saved.id,
          revision: nextRev,
          alfrescoVersionId: saved.versionLabel,
          nombreArchivo: saved.nombreArchivo,
          estado: saved.estado,
          motivoCambio: dto.comment?.trim() || null,
          responsable: saved.responsable,
          esVigente: false,
          ...buildCreateAudit(user),
        }),
      );
    }

    await this.alfrescoSyncService?.syncDocumentoFicha(saved, {
      codigo: saved.expediente?.codigo,
      titulo: saved.expediente?.titulo,
    });

    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_VERSIONADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        versionLabel: saved.versionLabel,
        revision: nextRev,
        comment: dto.comment,
      },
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

  async downloadVersion(
    id: string,
    versionId: string,
    attachment = true,
    user?: AuthenticatedUser,
  ): Promise<DownloadedContent & { fileName: string }> {
    if (user && this.permisosService) {
      await this.permisosService.assertPermiso(
        user,
        attachment ? 'DESCARGAR' : 'CONSULTAR',
      );
    }
    const documento = await this.accessService.findOne(id, user);
    const content = await this.alfrescoService.downloadVersionContent(
      documento.alfrescoNodeId,
      versionId,
      attachment,
    );

    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_VERSION_DESCARGADA',
        recursoTipo: 'DOCUMENTO',
        recursoId: documento.id,
        recursoNombre: documento.titulo,
        detalle: { versionId, alfrescoNodeId: documento.alfrescoNodeId },
      });
    }

    return {
      ...content,
      fileName: content.fileName || `${versionId}-${documento.nombreArchivo}`,
    };
  }
}
