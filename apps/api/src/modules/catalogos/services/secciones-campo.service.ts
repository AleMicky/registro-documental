import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  type AuditActor,
} from '../../../common';
import type {
  CreateSeccionCampoDto,
  UpdateSeccionCampoDto,
} from '../dto/secciones-campo.dto';
import { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CatSeccionCampo } from '../entities/cat-seccion-campo.entity';

/** Valor de `grupo` de un campo que no pertenece a ninguna sección. */
const SIN_SECCION = 'METADATOS';

@Injectable()
export class SeccionesCampoService {
  constructor(
    @InjectRepository(CatSeccionCampo)
    private readonly repo: Repository<CatSeccionCampo>,
  ) {}

  list(siteId: string): Promise<CatSeccionCampo[]> {
    return this.repo.find({
      where: { siteId: siteId.trim() },
      order: { nombre: 'ASC' },
    });
  }

  async create(
    dto: CreateSeccionCampoDto,
    user: AuditActor,
  ): Promise<CatSeccionCampo> {
    const siteId = dto.siteId.trim();
    const nombre = await this.nombreLibre(siteId, dto.nombre);
    return this.repo.save(
      this.repo.create({ siteId, nombre, ...buildCreateAudit(user) }),
    );
  }

  /** Renombra la sección y la mueve en los campos del sitio que la usan. */
  async update(
    id: string,
    dto: UpdateSeccionCampoDto,
    user: AuditActor,
  ): Promise<CatSeccionCampo> {
    const seccion = await this.buscar(id);
    const anterior = seccion.nombre;
    if (dto.nombre.trim().toUpperCase() === anterior) return seccion;
    const nombre = await this.nombreLibre(seccion.siteId, dto.nombre);

    return this.repo.manager.transaction(async (manager) => {
      await manager.update(
        CatCampoDocumento,
        { siteId: seccion.siteId, grupo: anterior },
        { grupo: nombre, ...buildUpdateAudit(user) },
      );
      Object.assign(seccion, { nombre }, buildUpdateAudit(user));
      return manager.save(seccion);
    });
  }

  /** Elimina la sección; sus campos quedan sin sección. */
  async remove(id: string, user: AuditActor): Promise<void> {
    const seccion = await this.buscar(id);
    await this.repo.manager.transaction(async (manager) => {
      await manager.update(
        CatCampoDocumento,
        { siteId: seccion.siteId, grupo: seccion.nombre },
        { grupo: SIN_SECCION, ...buildUpdateAudit(user) },
      );
      await manager.remove(seccion);
    });
  }

  private async buscar(id: string): Promise<CatSeccionCampo> {
    const seccion = await this.repo.findOne({ where: { id } });
    if (!seccion) throw new NotFoundException('La sección no existe.');
    return seccion;
  }

  private async nombreLibre(siteId: string, valor: string): Promise<string> {
    const nombre = valor.trim().toUpperCase();
    if (!nombre || nombre === SIN_SECCION) {
      throw new BadRequestException('Nombre de sección no válido.');
    }
    if (await this.repo.findOne({ where: { siteId, nombre } })) {
      throw new ConflictException('Ya existe una sección con ese nombre.');
    }
    return nombre;
  }
}
