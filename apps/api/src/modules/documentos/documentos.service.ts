import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AlfrescoService,
  type AlfrescoVersionList,
  type DownloadedContent,
  type UploadedFilePayload,
} from '../../integrations/alfresco';
import type { AuthenticatedUser } from '../auth';
import { ExpedientesService } from '../expedientes';
import type {
  CreateDocumentoDto,
  ListDocumentosQueryDto,
  UpdateDocumentoDto,
  UploadNewVersionDto,
} from './dto/documento.dto';
import { Documento, DocumentoEstado } from './entities/documento.entity';

export interface PaginatedDocumentosResponse {
  data: Documento[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class DocumentosService {
  private readonly logger = new Logger(DocumentosService.name);

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly expedientesService: ExpedientesService,
    private readonly alfrescoService: AlfrescoService,
  ) {}

  async create(
    file: UploadedFilePayload,
    dto: CreateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const codigo = dto.codigo?.trim() || null;

    if (codigo) {
      const existing = await this.documentoRepo.findOne({ where: { codigo } });
      if (existing) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

    let targetParentId = dto.parentFolderId;
    let targetRelativePath = dto.relativePath;

    if (dto.expedienteId) {
      const expediente = await this.expedientesService.findOne(dto.expedienteId);
      if (!expediente.alfrescoFolderId) {
        throw new BadRequestException(
          'El expediente indicado no tiene una carpeta asociada en Alfresco.',
        );
      }
      targetParentId = expediente.alfrescoFolderId;
      targetRelativePath = undefined;
    } else if (!targetParentId && !targetRelativePath) {
      const currentYear = new Date().getFullYear();
      targetRelativePath = `Documentos/${currentYear}`;
    }

    const uploadedNode = await this.alfrescoService.uploadDocument({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      parentId: targetParentId,
      name: dto.nombreArchivo?.trim() || file.originalname,
      relativePath: targetRelativePath,
      title: dto.titulo.trim(),
      description: dto.descripcion?.trim(),
      autoRename: true,
      comment: dto.comment?.trim(),
    });

    const alfrescoPath = uploadedNode.path?.name
      ? `${uploadedNode.path.name}/${uploadedNode.name}`
      : uploadedNode.name;

    const versionLabel = this.extractVersionLabel(uploadedNode.properties);

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoDocumental: dto.tipoDocumental?.trim() ?? null,
      nombreArchivo: uploadedNode.name,
      mimeType:
        uploadedNode.content?.mimeType ||
        file.mimetype ||
        'application/octet-stream',
      tamanoBytes: uploadedNode.content?.sizeInBytes ?? file.size,
      alfrescoNodeId: uploadedNode.id,
      alfrescoPath,
      versionLabel,
      estado: DocumentoEstado.ACTIVO,
      creadoPor: user.username || user.sub,
      actualizadoPor: user.username || user.sub,
    });

    try {
      return await this.documentoRepo.save(entity);
    } catch (error) {
      await this.cleanupAlfrescoNode(uploadedNode.id);
      throw error;
    }
  }

  async findAll(
    query: ListDocumentosQueryDto,
  ): Promise<PaginatedDocumentosResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.documentoRepo
      .createQueryBuilder('documento')
      .leftJoinAndSelect('documento.expediente', 'expediente')
      .orderBy('documento.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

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

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<Documento> {
    const documento = await this.documentoRepo.findOne({
      where: { id },
      relations: { expediente: true },
    });

    if (!documento) {
      throw new NotFoundException(`No se encontró el documento con ID "${id}".`);
    }

    return documento;
  }

  async download(
    id: string,
    attachment = true,
  ): Promise<DownloadedContent & { fileName: string }> {
    const documento = await this.findOne(id);
    const content = await this.alfrescoService.downloadContent(
      documento.alfrescoNodeId,
      attachment,
    );

    return {
      ...content,
      fileName: content.fileName || documento.nombreArchivo,
    };
  }

  async update(
    id: string,
    dto: UpdateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.findOne(id);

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
    if (dto.tipoDocumental !== undefined) {
      documento.tipoDocumental = dto.tipoDocumental.trim();
    }
    if (dto.estado !== undefined) {
      documento.estado = dto.estado;
    }

    documento.actualizadoPor = user.username || user.sub;

    return this.documentoRepo.save(documento);
  }

  async uploadNewVersion(
    id: string,
    file: UploadedFilePayload,
    dto: UploadNewVersionDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.findOne(id);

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
    documento.versionLabel = this.extractVersionLabel(
      updatedNode.properties,
      documento.versionLabel,
    );
    if (updatedNode.path?.name) {
      documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
    }
    documento.actualizadoPor = user.username || user.sub;

    return this.documentoRepo.save(documento);
  }

  async listVersions(id: string): Promise<AlfrescoVersionList> {
    const documento = await this.findOne(id);
    return this.alfrescoService.listVersions(documento.alfrescoNodeId);
  }

  async remove(id: string, permanent = false): Promise<void> {
    const documento = await this.findOne(id);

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
  }

  private extractVersionLabel(
    properties?: Record<string, unknown>,
    fallback = '1.0',
  ): string {
    const raw = properties?.['cm:versionLabel'];
    return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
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
