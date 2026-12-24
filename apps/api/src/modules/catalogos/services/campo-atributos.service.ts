import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type { CreateCampoAtributoDto } from '../dto/campo-opciones.dto';
import { CatCampoAtributo } from '../entities/cat-campo-atributo.entity';

@Injectable()
export class CampoAtributosService {
  constructor(
    @InjectRepository(CatCampoAtributo)
    private readonly repo: Repository<CatCampoAtributo>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  async create(
    dto: CreateCampoAtributoDto,
    user: AuditActor,
  ): Promise<CatCampoAtributo> {
    const etiqueta = dto.etiqueta.trim();
    const where = { campoId: dto.campoId, etiqueta };
    if (await this.repo.findOne({ where })) {
      throw new ConflictException(`Ya existe el atributo "${etiqueta}".`);
    }
    const saved = await this.repo.save(
      this.repo.create({ ...where, tipo: dto.tipo, ...buildCreateAudit(user) }),
    );
    await this.registrar('CAMPO_ATRIBUTO_CREADO', saved, user);
    return saved;
  }

  async remove(id: string, user: AuditActor): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Atributo no encontrado.');
    await this.repo.delete({ id });
    await this.registrar('CAMPO_ATRIBUTO_ELIMINADO', existing, user);
  }

  private async registrar(
    accion: string,
    atributo: CatCampoAtributo,
    user: AuditActor,
  ): Promise<void> {
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion,
      recursoTipo: 'CATALOGO',
      recursoId: atributo.id,
      recursoNombre: atributo.etiqueta,
    });
  }
}
