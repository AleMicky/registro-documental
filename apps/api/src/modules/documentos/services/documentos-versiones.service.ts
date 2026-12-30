import { openAsBlob } from 'node:fs';
import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Optional,
} from '@nestjs/common';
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
import type { UploadNewVersionDto } from '../dto/version-documento.dto';
import { DocumentoRevision } from '../entities/documento-revision.entity';
import { Documento } from '../entities/documento.entity';
import { extractVersionLabel } from '../utils/documentos.helpers';
import {
  codigoConRevision,
  siguienteRevision,
} from '../utils/revision-siguiente';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { CodificacionDinamicaService } from './codificacion-dinamica.service';
import { EstadosDocumentalesService } from '../../catalogos/services/estados-documentales.service';
import { CodificacionService } from './codificacion.service';
import { DocumentosAccessService } from './documentos-access.service';
import { nombreArchivoDesdeTitulo } from '../utils/nombre-archivo';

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
    private readonly codificacionDinamicaService?: CodificacionDinamicaService,
    @Optional()
    private readonly estadosService?: EstadosDocumentalesService,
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
    await this.accessService.assertConfidencialidadAccess(documento, user);

    if (!this.estadosService) {
      throw new InternalServerErrorException(
        'No está disponible el catálogo de estados documentales.',
      );
    }
    if (
      !this.alfrescoService.isAppAdmin(user) &&
      (await this.estadosService.codigosRetirados()).includes(documento.estado)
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

    if (!this.parametrosService || !this.codificacionService) {
      throw new InternalServerErrorException(
        'No están disponibles los servicios para registrar revisiones.',
      );
    }
    const formato = await this.parametrosService.getFormatoRevision();
    const currentRev = documento.revision || formato.inicial;
    const formatoSitio = await this.resolverFormatoSitio(
      documento.alfrescoNodeId,
    );
    const nextRev =
      (formatoSitio && siguienteRevision(currentRev, formatoSitio)) ||
      this.codificacionService.nextRevision(
        currentRev,
        formato.prefijo,
        formato.digitos,
      );

    // El archivo conserva su nombre; solo cambia si el formato es distinto.
    const cambiaExtension =
      Boolean(documento.nombreArchivo) &&
      this.codificacionService.extractExtension(file.originalname) !==
        this.codificacionService.extractExtension(documento.nombreArchivo);
    const nextName =
      dto.nombreArchivo?.trim() ||
      (cambiaExtension
        ? nombreArchivoDesdeTitulo(documento.titulo, file.originalname)
        : undefined);

    const estadoNuevo = await this.estadosService.resolverEstadoNuevo();

    const updatedNode = await this.alfrescoService.updateContent(
      documento.alfrescoNodeId,
      await openAsBlob(file.path, { type: file.mimetype }),
      {
        mimeType: file.mimetype,
        majorVersion: dto.majorVersion ?? false,
        comment: dto.comment?.trim(),
        name: nextName,
      },
    );

    documento.nombreArchivo = updatedNode.name;
    documento.mimeType =
      updatedNode.content?.mimeType || file.mimetype || documento.mimeType;
    documento.tamanoBytes = updatedNode.content?.sizeInBytes ?? file.size;
    documento.versionLabel = extractVersionLabel(
      updatedNode.properties,
      documento.versionLabel,
    );
    documento.revision = nextRev;
    // La revisión nueva no hereda la aprobación de la anterior, que sigue
    // vigente en el historial hasta que se publique esta.
    documento.estado = estadoNuevo;
    documento.aprobo = null;
    documento.fechaAprobacion = null;
    documento.evidenciaAprobacion = null;
    if (documento.codigo) {
      documento.codigo = codigoConRevision(
        documento.codigo,
        currentRev,
        nextRev,
      );
    } else if (documento.codigoBase) {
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
      nodosModificados: [saved.alfrescoNodeId],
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

  private async resolverFormatoSitio(nodeId: string) {
    if (!this.codificacionDinamicaService) return null;
    const node = await this.alfrescoService.getNode(nodeId);
    return this.codificacionDinamicaService.getFormatoRevisionSitio({
      folderId: node.parentId,
    });
  }
}
