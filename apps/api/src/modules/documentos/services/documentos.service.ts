import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildPaginatedResponse,
  buildUpdateAudit,
  type PaginatedResponse,
} from '../../../common';
import {
  AlfrescoService,
  type UploadedFilePayload,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { ExpedienteEstado, ExpedientesService } from '../../expedientes';
import { CarpetaMetadatosService } from '../../repositorio';
import type { CreateDocumentoDto } from '../dto/create-documento.dto';
import type { ListDocumentosQueryDto } from '../dto/list-documentos.dto';
import type { UpdateDocumentoDto } from '../dto/update-documento.dto';
import {
  Documento,
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';
import { extractVersionLabel } from '../utils/documentos.helpers';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { CodificacionDinamicaService } from './codificacion-dinamica.service';
import { CodificacionService } from './codificacion.service';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosService {
  private readonly logger = new Logger(DocumentosService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly expedientesService: ExpedientesService,
    private readonly alfrescoService: AlfrescoService,
    private readonly accessService: DocumentosAccessService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly codificacionService?: CodificacionService,
    @Optional()
    private readonly alfrescoSyncService?: AlfrescoMetadatosSyncService,
    @Optional()
    private readonly carpetaMetadatosService?: CarpetaMetadatosService,
    @Optional()
    private readonly codificacionDinamicaService?: CodificacionDinamicaService,
  ) {}

  private getRevisionInicial(): Promise<string> {
    if (!this.codificacionService) {
      throw new InternalServerErrorException(
        'No está disponible el servicio de codificación.',
      );
    }
    return this.codificacionService.getRevisionInicial();
  }

  async create(
    file: UploadedFilePayload,
    dto: CreateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    let codigo = dto.codigo?.trim().toUpperCase() || null;
    let codigoBase: string | null = null;
    let revision =
      dto.revision?.trim().toUpperCase() ||
      (await this.getRevisionInicial());

    if (codigo) {
      const existing = await this.documentoRepo.findOne({ where: { codigo } });
      if (existing) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

    let targetParentId = dto.parentFolderId;
    let targetRelativePath: string | undefined;
    let proyectoCodigo: string | null =
      dto.proyectoCodigo?.trim().toUpperCase() || null;
    let proyectoNombre: string | null = null;

    if (dto.expedienteId) {
      const expediente = await this.expedientesService.findOne(
        dto.expedienteId,
        user,
      );
      proyectoCodigo = expediente.codigo;
      proyectoNombre = expediente.titulo;
      if (
        (expediente.estado === ExpedienteEstado.CERRADO ||
          expediente.estado === ExpedienteEstado.ARCHIVADO) &&
        !this.alfrescoService.isAppAdmin(user)
      ) {
        throw new ForbiddenException(
          `No se pueden cargar documentos en un expediente en estado ${expediente.estado}.`,
        );
      }
      if (!expediente.alfrescoFolderId) {
        throw new BadRequestException(
          'El expediente indicado no tiene una carpeta asociada en Alfresco.',
        );
      }
      await this.alfrescoService.assertUserNodePermission(
        expediente.alfrescoFolderId,
        user,
        'create',
        { ownerUsername: expediente.creadoPor },
      );
      targetParentId = expediente.alfrescoFolderId;
    } else if (targetParentId) {
      const permissions = await this.alfrescoService.checkUserFolderPermissions(
        targetParentId,
        user.username,
        undefined,
        user.roles,
      );
      if (!permissions.canUpload) {
        throw new ForbiddenException(permissions.reason);
      }
    } else {
      const currentYear = new Date().getFullYear();
      targetRelativePath = `Documentos/${currentYear}`;
    }

    const folderMetaDefaults =
      targetParentId && this.carpetaMetadatosService
        ? await this.carpetaMetadatosService
            .getEffectiveConfig(targetParentId)
            .catch(() => null)
        : null;

    const resolvedTipoDocumental =
      dto.tipoDocumental?.trim().toUpperCase() ||
      folderMetaDefaults?.defaultTipoDocumental?.trim().toUpperCase() ||
      null;
    const resolvedEspecialidadCodigo =
      dto.especialidadCodigo?.trim().toUpperCase() ||
      folderMetaDefaults?.defaultEspecialidadCodigo?.trim().toUpperCase() ||
      null;
    const resolvedEtapaCodigo =
      dto.etapaCodigo?.trim().toUpperCase() ||
      folderMetaDefaults?.defaultEtapaCodigo?.trim().toUpperCase() ||
      null;
    const resolvedConfidencialidad =
      dto.confidencialidad ??
      (folderMetaDefaults?.defaultConfidencialidad as DocumentoConfidencialidad | null) ??
      null;
    const resolvedEstado =
      (folderMetaDefaults?.defaultEstado as DocumentoEstado | null) ??
      DocumentoEstado.ACTIVO;
    const resolvedResponsable =
      dto.responsable?.trim() ||
      folderMetaDefaults?.defaultResponsable?.trim() ||
      user.username;
    const resolvedPalabrasClave =
      dto.palabrasClave && dto.palabrasClave.length > 0
        ? dto.palabrasClave
        : (folderMetaDefaults?.defaultPalabrasClave ?? []);

    const resolvedMetadatosExtra = {
      ...(folderMetaDefaults?.valoresPorDefecto ?? {}),
      ...(dto.metadatosExtra ?? {}),
    };

    if (this.codificacionDinamicaService) {
      const codOptions = {
        folderId: targetParentId,
        esquemaId: folderMetaDefaults?.esquemaCodificacionId ?? undefined,
      };
      const esquemaActivo =
        await this.codificacionDinamicaService.getEsquemaActivo(codOptions);
      if (esquemaActivo) {
        const valoresCodificacion: Record<string, unknown> = {
          ...resolvedMetadatosExtra,
          proyectoCodigo,
          etapaCodigo: resolvedEtapaCodigo,
          especialidadCodigo: resolvedEspecialidadCodigo,
          tipoDocumental: resolvedTipoDocumental,
          confidencialidad: resolvedConfidencialidad,
          estado: resolvedEstado,
          responsable: resolvedResponsable,
        };
        const previewCheck =
          await this.codificacionDinamicaService.previewDinamico(
            valoresCodificacion,
            codOptions,
          );
        if (previewCheck.listoParaGenerar) {
          const generated =
            await this.codificacionDinamicaService.reservarDinamico(
              valoresCodificacion,
              codOptions,
            );
          codigoBase = generated.codigoBase;
          revision = generated.revision;
          codigo = generated.codigoCompleto;
        }
      }
    } else if (
      !codigo &&
      this.codificacionService &&
      proyectoCodigo &&
      resolvedEtapaCodigo &&
      resolvedEspecialidadCodigo &&
      resolvedTipoDocumental
    ) {
      const generated = await this.codificacionService.reservarCodigo({
        proyectoCodigo,
        etapaCodigo: resolvedEtapaCodigo,
        especialidadCodigo: resolvedEspecialidadCodigo,
        tipoDocumentalCodigo: resolvedTipoDocumental,
      });
      codigoBase = generated.codigoBase;
      revision = generated.revision;
      codigo = generated.codigoCompleto;
    }

    const formatoExtension = this.codificacionService
      ? this.codificacionService.extractExtension(file.originalname)
      : file.originalname.split('.').pop()?.toUpperCase().slice(0, 20) || 'BIN';

    const resolvedFileName =
      dto.nombreArchivo?.trim() ||
      (codigoBase && this.codificacionService
        ? this.codificacionService.normalizarNombreArchivo(
            codigoBase,
            revision,
            file.originalname,
          )
        : file.originalname);

    const uploadedNode = await this.alfrescoService.uploadDocument({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      parentId: targetParentId,
      name: resolvedFileName,
      relativePath: targetRelativePath,
      title: dto.titulo.trim(),
      description: dto.descripcion?.trim(),
      autoRename: true,
      comment: dto.comment?.trim(),
      properties: {
        'cm:author': user.username,
      },
    });

    const alfrescoPath = uploadedNode.path?.name
      ? `${uploadedNode.path.name}/${uploadedNode.name}`
      : uploadedNode.name;

    const versionLabel = extractVersionLabel(uploadedNode.properties);

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo,
      codigoBase,
      revision,
      codigoOrigen: dto.codigoOrigen?.trim() || null,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoDocumental: resolvedTipoDocumental,
      especialidadCodigo: resolvedEspecialidadCodigo,
      etapaCodigo: resolvedEtapaCodigo,
      confidencialidad: resolvedConfidencialidad,
      fechaDocumento: dto.fechaNoIdentificada
        ? null
        : (dto.fechaDocumento ?? null),
      fechaNoIdentificada: dto.fechaNoIdentificada ?? false,
      responsable: resolvedResponsable,
      elaboro: dto.elaboro?.trim() || null,
      reviso: dto.reviso ?? [],
      aprobo: dto.aprobo?.trim() || null,
      evidenciaAprobacion: dto.evidenciaAprobacion?.trim() || null,
      formatoExtension,
      palabrasClave: resolvedPalabrasClave,
      proyectosRelacionados: dto.proyectosRelacionados ?? [],
      metadatosExtra: resolvedMetadatosExtra,
      nombreArchivo: uploadedNode.name,
      mimeType:
        uploadedNode.content?.mimeType ||
        file.mimetype ||
        'application/octet-stream',
      tamanoBytes: uploadedNode.content?.sizeInBytes ?? file.size,
      alfrescoNodeId: uploadedNode.id,
      alfrescoPath,
      versionLabel,
      estado: resolvedEstado,
      ...buildCreateAudit(user),
    });

    try {
      const saved = await this.documentoRepo.save(entity);
      await this.alfrescoSyncService?.syncDocumentoFicha(saved, {
        codigo: proyectoCodigo,
        titulo: proyectoNombre,
      });
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_CREADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: saved.id,
        recursoNombre: saved.titulo,
        detalle: {
          alfrescoNodeId: saved.alfrescoNodeId,
          nombreArchivo: saved.nombreArchivo,
          codigo: saved.codigo,
          especialidadCodigo: saved.especialidadCodigo,
          etapaCodigo: saved.etapaCodigo,
          proyectoNombre,
          confidencialidad: saved.confidencialidad,
        },
      });
      return saved;
    } catch (error) {
      await this.cleanupAlfrescoNode(uploadedNode.id);
      throw error;
    }
  }

  async findAll(
    query: ListDocumentosQueryDto,
    user?: AuthenticatedUser,
  ): Promise<PaginatedResponse<Documento>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .orderBy('documento.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (user && !this.alfrescoService.isAppAdmin(user)) {
      const userSites = await this.alfrescoService
        .listUserSites(user.username)
        .catch(() => []);
      const sitePathClauses = userSites.map(
        (_, index) => `documento.alfrescoPath LIKE :sitePath${index}`,
      );
      const sitePathParams = Object.fromEntries(
        userSites.map((site, index) => [
          `sitePath${index}`,
          `%/Sites/${site.id}/%`,
        ]),
      );

      if (sitePathClauses.length > 0) {
        qb.andWhere(
          `(documento.creadoPor = :currentUsername OR ${sitePathClauses.join(' OR ')})`,
          {
            currentUsername: user.username,
            ...sitePathParams,
          },
        );
      } else {
        qb.andWhere('documento.creadoPor = :currentUsername', {
          currentUsername: user.username,
        });
      }

      const restringidos = this.accessService.canReadReservada(user)
        ? []
        : await this.accessService.getNivelesRestringidos();
      if (restringidos.length > 0) {
        qb.andWhere(
          '(documento.confidencialidad IS NULL OR documento.confidencialidad NOT IN (:...restringidos) OR documento.creadoPor = :currentUsername)',
          {
            restringidos,
            currentUsername: user.username,
          },
        );
      }
    }

    if (query.expedienteId) {
      qb.andWhere('documento.expedienteId = :expedienteId', {
        expedienteId: query.expedienteId,
      });
    }

    if (query.tipoDocumental) {
      qb.andWhere('documento.tipoDocumental = :tipoDocumental', {
        tipoDocumental: query.tipoDocumental,
      });
    }

    if (query.estado) {
      qb.andWhere('documento.estado = :estado', { estado: query.estado });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(documento.codigo ILIKE :term OR documento.titulo ILIKE :term OR documento.nombreArchivo ILIKE :term)',
        { term },
      );
    }

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResponse(data, total, page, limit);
  }

  findOne(id: string, user?: AuthenticatedUser): Promise<Documento> {
    return this.accessService.findOne(id, user);
  }

  async update(
    id: string,
    dto: UpdateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id);
    await this.accessService.assertConfidencialidadAccess(documento, user);

    if (
      (documento.estado === DocumentoEstado.ANULADO ||
        documento.estado === DocumentoEstado.ARCHIVADO) &&
      !this.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        `No se puede editar un documento en estado ${documento.estado}.`,
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    const nextTipoDocumental =
      dto.tipoDocumental !== undefined
        ? dto.tipoDocumental.trim() || null
        : documento.tipoDocumental;

    const needsAlfrescoSync =
      dto.nombreArchivo !== undefined ||
      dto.titulo !== undefined ||
      dto.descripcion !== undefined;

    if (needsAlfrescoSync) {
      const updatedNode = await this.alfrescoService.updateNode(
        documento.alfrescoNodeId,
        {
          name: dto.nombreArchivo?.trim(),
          title: dto.titulo?.trim(),
          description: dto.descripcion?.trim(),
        },
      );

      documento.nombreArchivo = updatedNode.name;
      if (updatedNode.path?.name) {
        documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
      }
    }

    if (dto.titulo !== undefined) {
      documento.titulo = dto.titulo.trim();
    }
    if (dto.descripcion !== undefined) {
      documento.descripcion = dto.descripcion.trim();
    }
    if (dto.codigoOrigen !== undefined) {
      documento.codigoOrigen = dto.codigoOrigen.trim() || null;
    }
    if (dto.tipoDocumental !== undefined) {
      documento.tipoDocumental = nextTipoDocumental;
    }
    if (dto.especialidadCodigo !== undefined) {
      documento.especialidadCodigo =
        dto.especialidadCodigo.trim().toUpperCase() || null;
    }
    if (dto.etapaCodigo !== undefined) {
      documento.etapaCodigo = dto.etapaCodigo.trim().toUpperCase() || null;
    }
    if (dto.confidencialidad !== undefined) {
      documento.confidencialidad = dto.confidencialidad;
    }
    if (dto.estado !== undefined) {
      documento.estado = dto.estado;
    }
    if (dto.fechaNoIdentificada !== undefined) {
      documento.fechaNoIdentificada = dto.fechaNoIdentificada;
      if (dto.fechaNoIdentificada) documento.fechaDocumento = null;
    }
    if (dto.fechaDocumento !== undefined && !documento.fechaNoIdentificada) {
      documento.fechaDocumento = dto.fechaDocumento || null;
    }
    if (dto.responsable !== undefined) {
      documento.responsable = dto.responsable.trim() || null;
    }
    if (dto.elaboro !== undefined) {
      documento.elaboro = dto.elaboro.trim() || null;
    }
    if (dto.reviso !== undefined) {
      documento.reviso = dto.reviso;
    }
    if (dto.aprobo !== undefined) {
      documento.aprobo = dto.aprobo.trim() || null;
    }
    if (dto.evidenciaAprobacion !== undefined) {
      documento.evidenciaAprobacion = dto.evidenciaAprobacion.trim() || null;
    }
    if (dto.palabrasClave !== undefined) {
      documento.palabrasClave = dto.palabrasClave;
    }
    if (dto.proyectosRelacionados !== undefined) {
      documento.proyectosRelacionados = dto.proyectosRelacionados;
    }
    if (dto.metadatosExtra !== undefined) {
      documento.metadatosExtra = {
        ...(documento.metadatosExtra ?? {}),
        ...dto.metadatosExtra,
      };
    }

    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);
    await this.alfrescoSyncService?.syncDocumentoFicha(saved, {
      codigo: saved.expediente?.codigo,
      titulo: saved.expediente?.titulo,
    });
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_ACTUALIZADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        estado: saved.estado,
        confidencialidad: saved.confidencialidad,
      },
    });
    return saved;
  }

  async remove(
    id: string,
    permanent = false,
    user?: AuthenticatedUser,
  ): Promise<void> {
    const documento = await this.accessService.findOne(id);

    if (user) {
      try {
        await this.alfrescoService.assertUserNodePermission(
          documento.alfrescoNodeId,
          user,
          'delete',
          { ownerUsername: documento.creadoPor },
        );
      } catch (error) {
        const isOwnerOrAdmin =
          this.alfrescoService.isAppAdmin(user) ||
          documento.creadoPor?.toLowerCase() === user.username.toLowerCase();
        if (!(error instanceof NotFoundException && isOwnerOrAdmin)) {
          throw error;
        }
      }
    }

    try {
      await this.alfrescoService.deleteNode(
        documento.alfrescoNodeId,
        permanent,
      );
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
      this.logger.warn(
        `El nodo ${documento.alfrescoNodeId} ya no existía en Alfresco al eliminar documento ${id}.`,
      );
    }

    await this.documentoRepo.remove(documento);
    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_ELIMINADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: documento.id,
        recursoNombre: documento.titulo,
        detalle: { alfrescoNodeId: documento.alfrescoNodeId, permanent },
      });
    }
  }

  private async cleanupAlfrescoNode(nodeId: string): Promise<void> {
    try {
      await this.alfrescoService.deleteNode(nodeId, true);
    } catch (cleanupError) {
      this.logger.warn(
        `No se pudo revertir el nodo ${nodeId} en Alfresco tras error de BD: ${
          cleanupError instanceof Error
            ? cleanupError.message
            : String(cleanupError)
        }`,
      );
    }
  }
}
