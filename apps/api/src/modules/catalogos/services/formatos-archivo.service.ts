import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  extensionDeArchivo,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateFormatoArchivoDto,
  UpdateFormatoArchivoDto,
} from '../dto/formatos-archivo.dto';
import { CatFormatoArchivo } from '../entities/cat-formato-archivo.entity';

@Injectable()
export class FormatosArchivoService {
  constructor(
    @InjectRepository(CatFormatoArchivo)
    private readonly repo: Repository<CatFormatoArchivo>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloActivos = false): Promise<CatFormatoArchivo[]> {
    return this.repo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { categoria: 'ASC', extension: 'ASC' },
    });
  }

  /** Solo se aceptan archivos con un formato activo del catálogo. */
  async validarArchivo(nombre: string): Promise<void> {
    const extension = extensionDeArchivo(nombre);
    const permitido =
      extension &&
      (await this.repo.existsBy({ extension, activo: true }));
    if (!permitido) {
      throw new BadRequestException(
        extension
          ? `El formato "${extension}" no está habilitado en el catálogo de formatos.`
          : `El archivo "${nombre}" no tiene extensión.`,
      );
    }
  }

  /** Al renombrar solo importa si cambia la extensión: lo antiguo sigue editable. */
  async validarRenombrado(actual: string, nuevo: string): Promise<void> {
    if (extensionDeArchivo(actual) === extensionDeArchivo(nuevo)) return;
    await this.validarArchivo(nuevo);
  }

  async create(
    dto: CreateFormatoArchivoDto,
    user: AuditActor,
  ): Promise<CatFormatoArchivo> {
    const extension = dto.extension.trim().replace(/^\./, '').toUpperCase();
    const dup = await this.repo.findOne({ where: { extension } });
    if (dup) {
      throw new ConflictException(
        `Ya existe el formato con extensión "${extension}".`,
      );
    }

    const saved = await this.repo.save(
      this.repo.create({
        categoria: dto.categoria.trim(),
        extension,
        mimeType: dto.mimeType?.trim() || null,
        visualizableWeb: dto.visualizableWeb ?? false,
        descripcion: dto.descripcion?.trim() || null,
        activo: dto.activo ?? true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_FORMATO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.extension} (${saved.categoria})`,
    });
    return saved;
  }

  async update(
    id: string,
    dto: UpdateFormatoArchivoDto,
    user: AuditActor,
  ): Promise<CatFormatoArchivo> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró el formato "${id}".`);
    }
    if (dto.categoria !== undefined) entity.categoria = dto.categoria.trim();
    if (dto.mimeType !== undefined) {
      entity.mimeType = dto.mimeType.trim() || null;
    }
    if (dto.visualizableWeb !== undefined) {
      entity.visualizableWeb = dto.visualizableWeb;
    }
    if (dto.descripcion !== undefined) {
      entity.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.activo !== undefined) entity.activo = dto.activo;
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_FORMATO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: saved.extension,
    });
    return saved;
  }

  async delete(id: string, user: AuditActor): Promise<void> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró el formato "${id}".`);
    }
    await this.repo.remove(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_FORMATO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: entity.extension,
    });
  }
}
