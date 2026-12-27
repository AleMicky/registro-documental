import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateEstadoDocumentalDto,
  UpdateEstadoDocumentalDto,
} from '../dto/estados-documentales.dto';
import { CatEstadoDocumental } from '../entities/cat-estado-documental.entity';

@Injectable()
export class EstadosDocumentalesService {
  constructor(
    @InjectRepository(CatEstadoDocumental)
    private readonly repo: Repository<CatEstadoDocumental>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  list(soloActivos = false): Promise<CatEstadoDocumental[]> {
    return this.repo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  /**
   * Estado con el que entra un documento o una revisión nueva. El preferido
   * (p. ej. el de la carpeta) solo vale si no equivale a una aprobación.
   */
  async resolverEstadoNuevo(preferido?: string | null): Promise<string> {
    const estados = await this.list(true);
    const elegido = estados.find(
      (e) => e.codigo === preferido && !e.esVigente && !e.bloqueaEdicion,
    );
    const estado = elegido ?? estados.find((e) => e.esInicial);
    if (!estado) {
      throw new InternalServerErrorException(
        'No hay un estado documental inicial activo en Catálogos.',
      );
    }
    return estado.codigo;
  }

  async codigosRetirados(): Promise<string[]> {
    const estados = await this.list();
    return estados.filter((e) => e.esRetirado).map((e) => e.codigo);
  }

  async codigosVigentes(): Promise<string[]> {
    const estados = await this.list();
    return estados.filter((e) => e.esVigente).map((e) => e.codigo);
  }

  /** Un retiro se puede fijar editando la ficha: nunca debe aprobar nada. */
  private assertRetiroCoherente(estado: Partial<CatEstadoDocumental>): void {
    if (estado.esRetirado && (estado.esVigente || estado.esInicial)) {
      throw new BadRequestException(
        'Un estado de retiro no puede ser inicial ni vigente.',
      );
    }
  }

  async create(
    dto: CreateEstadoDocumentalDto,
    user: AuditActor,
  ): Promise<CatEstadoDocumental> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();

    const dup = await this.repo.findOne({ where: [{ codigo }, { nombre }] });
    if (dup) {
      throw new ConflictException(
        `Ya existe un estado documental con código "${codigo}" o nombre "${nombre}".`,
      );
    }

    this.assertRetiroCoherente(dto);

    const saved = await this.repo.save(
      this.repo.create({
        codigo,
        nombre,
        descripcion: dto.descripcion?.trim() || null,
        orden: dto.orden ?? 0,
        esInicial: dto.esInicial ?? false,
        esVigente: dto.esVigente ?? false,
        bloqueaEdicion: dto.bloqueaEdicion ?? false,
        esRetirado: dto.esRetirado ?? false,
        colorVariant: dto.colorVariant?.trim() || 'secondary',
        activo: dto.activo ?? true,
        ...buildCreateAudit(user),
      }),
    );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_ESTADO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });
    return saved;
  }

  async update(
    id: string,
    dto: UpdateEstadoDocumentalDto,
    user: AuditActor,
  ): Promise<CatEstadoDocumental> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`No se encontró el estado "${id}".`);
    }

    if (dto.nombre !== undefined) entity.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) {
      entity.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.orden !== undefined) entity.orden = dto.orden;
    if (dto.esInicial !== undefined) entity.esInicial = dto.esInicial;
    if (dto.esVigente !== undefined) entity.esVigente = dto.esVigente;
    if (dto.bloqueaEdicion !== undefined) {
      entity.bloqueaEdicion = dto.bloqueaEdicion;
    }
    if (dto.esRetirado !== undefined) entity.esRetirado = dto.esRetirado;
    this.assertRetiroCoherente(entity);
    if (dto.colorVariant !== undefined) {
      entity.colorVariant = dto.colorVariant.trim();
    }
    if (dto.activo !== undefined) entity.activo = dto.activo;
    Object.assign(entity, buildUpdateAudit(user));

    const saved = await this.repo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CATALOGO_ESTADO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });
    return saved;
  }
}
