import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../integrations/alfresco';
import type { AuthenticatedUser } from '../auth';
import type {
  CreateExpedienteDto,
  ListExpedientesQueryDto,
  UpdateExpedienteDto,
} from './dto/expediente.dto';
import { Expediente, ExpedienteEstado } from './entities/expediente.entity';

export interface PaginatedExpedientesResponse {
  data: Expediente[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class ExpedientesService {
  private readonly logger = new Logger(ExpedientesService.name);

  constructor(
    @InjectRepository(Expediente)
    private readonly expedienteRepo: Repository<Expediente>,
    private readonly alfrescoService: AlfrescoService,
  ) {}

  async create(
    dto: CreateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    const codigo = dto.codigo.trim();
    const existing = await this.expedienteRepo.findOne({ where: { codigo } });

    if (existing) {
      throw new ConflictException(
        `Ya existe un expediente registrado con el código "${codigo}".`,
      );
    }

    const currentYear = new Date().getFullYear();
    const folder = await this.alfrescoService.createFolder({
      name: codigo,
      parentId: dto.parentFolderId,
      relativePath: dto.parentFolderId ? undefined : `Expedientes/${currentYear}`,
      title: dto.titulo.trim(),
      description: dto.descripcion?.trim(),
      autoRename: false,
    });

    const alfrescoPath = folder.path?.name
      ? `${folder.path.name}/${folder.name}`
      : folder.name;

    const entity = this.expedienteRepo.create({
      codigo,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      estado: dto.estado ?? ExpedienteEstado.BORRADOR,
      alfrescoFolderId: folder.id,
      alfrescoPath,
      creadoPor: user.username || user.sub,
      actualizadoPor: user.username || user.sub,
    });

    try {
      return await this.expedienteRepo.save(entity);
    } catch (error) {
      await this.cleanupAlfrescoFolder(folder.id);
      throw error;
    }
  }

  async findAll(
    query: ListExpedientesQueryDto,
  ): Promise<PaginatedExpedientesResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const qb = this.expedienteRepo
      .createQueryBuilder('expediente')
      .orderBy('expediente.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.estado) {
      qb.andWhere('expediente.estado = :estado', { estado: query.estado });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(expediente.codigo ILIKE :term OR expediente.titulo ILIKE :term)',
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

  async findOne(id: string): Promise<Expediente> {
    const expediente = await this.expedienteRepo.findOne({
      where: { id },
      relations: { documentos: true },
    });

    if (!expediente) {
      throw new NotFoundException(`No se encontró el expediente con ID "${id}".`);
    }

    return expediente;
  }

  async update(
    id: string,
    dto: UpdateExpedienteDto,
    user: AuthenticatedUser,
  ): Promise<Expediente> {
    const expediente = await this.findOne(id);

    if (dto.titulo !== undefined) {
      expediente.titulo = dto.titulo.trim();
    }
    if (dto.descripcion !== undefined) {
      expediente.descripcion = dto.descripcion.trim();
    }
    if (dto.estado !== undefined) {
      expediente.estado = dto.estado;
    }

    expediente.actualizadoPor = user.username || user.sub;

    if (
      expediente.alfrescoFolderId &&
      (dto.titulo !== undefined || dto.descripcion !== undefined)
    ) {
      await this.alfrescoService.updateNode(expediente.alfrescoFolderId, {
        title: dto.titulo?.trim(),
        description: dto.descripcion?.trim(),
      });
    }

    return this.expedienteRepo.save(expediente);
  }

  async remove(id: string, permanent = false): Promise<void> {
    const expediente = await this.findOne(id);

    if (expediente.alfrescoFolderId) {
      try {
        await this.alfrescoService.deleteNode(
          expediente.alfrescoFolderId,
          permanent,
        );
      } catch (error) {
        if (!(error instanceof NotFoundException)) {
          throw error;
        }
        this.logger.warn(
          `La carpeta ${expediente.alfrescoFolderId} ya no existía en Alfresco al eliminar expediente ${id}.`,
        );
      }
    }

    await this.expedienteRepo.remove(expediente);
  }

  private async cleanupAlfrescoFolder(folderId: string): Promise<void> {
    try {
      await this.alfrescoService.deleteNode(folderId, true);
    } catch (cleanupError) {
      this.logger.warn(
        `No se pudo revertir la carpeta ${folderId} en Alfresco tras error de BD: ${
          cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
        }`,
      );
    }
  }
}
