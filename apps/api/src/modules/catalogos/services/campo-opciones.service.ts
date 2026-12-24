import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type { SaveCampoOpcionDto } from '../dto/campo-opciones.dto';
import { CatCampoAtributo } from '../entities/cat-campo-atributo.entity';
import { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CatCampoOpcionAtributo } from '../entities/cat-campo-opcion-atributo.entity';
import { CatCampoOpcionCondicion } from '../entities/cat-campo-opcion-condicion.entity';
import { CatCampoOpcion } from '../entities/cat-campo-opcion.entity';
import { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';
import type { CampoOpcionesResponse } from '../types/campo-opciones.types';
import { generaCiclo } from './campo-opciones.ciclos';

@Injectable()
export class CampoOpcionesService {
  constructor(
    @InjectRepository(CatCampoOpcion)
    private readonly opciones: Repository<CatCampoOpcion>,
    @InjectRepository(CatCampoOpcionAtributo)
    private readonly valores: Repository<CatCampoOpcionAtributo>,
    @InjectRepository(CatCampoOpcionCondicion)
    private readonly condiciones: Repository<CatCampoOpcionCondicion>,
    @InjectRepository(CatCampoAtributo)
    private readonly atributos: Repository<CatCampoAtributo>,
    @InjectRepository(CatCampoDocumento)
    private readonly campos: Repository<CatCampoDocumento>,
    @InjectRepository(CatTipoDocumental)
    private readonly tipos: Repository<CatTipoDocumental>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  /** Opciones globales más las del sitio indicado. */
  async list(siteId?: string, todos = false): Promise<CampoOpcionesResponse> {
    const global = { siteId: IsNull() };
    const [opciones, atributos, campos] = await Promise.all([
      this.opciones.find({
        where: todos ? {} : siteId ? [global, { siteId }] : global,
        order: { createdAt: 'ASC', codigo: 'ASC' },
      }),
      this.atributos.find({ order: { createdAt: 'ASC' } }),
      this.campos.find(),
    ]);
    const ids = opciones.map((o) => o.id);
    const [valores, condiciones] = ids.length
      ? await Promise.all([
          this.valores.find({ where: { opcionId: In(ids) } }),
          this.condiciones.find({ where: { opcionId: In(ids) } }),
        ])
      : [[], []];
    const porId = new Map(opciones.map((o) => [o.id, o]));
    const claves = new Map(campos.map((c) => [c.id, c.clave]));
    const tipoIds = condiciones.flatMap((c) => c.tipoDocumentalId ?? []);
    const tipos = tipoIds.length
      ? await this.tipos.find({ where: { id: In(tipoIds) } })
      : [];
    const tiposPorId = new Map(tipos.map((t) => [t.id, t]));
    const claveTipo =
      campos.find((c) => c.catalogoFuente === 'tipos-documentales')?.clave ??
      'tipoDocumental';

    return {
      atributos: atributos.map(({ id, campoId, etiqueta, tipo }) => ({
        id,
        campoId,
        etiqueta,
        tipo,
      })),
      opciones: opciones.map((opcion) => ({
        id: opcion.id,
        campoId: opcion.campoId,
        siteId: opcion.siteId,
        codigo: opcion.codigo,
        valor: opcion.valor,
        atributos: Object.fromEntries(
          valores
            .filter((v) => v.opcionId === opcion.id)
            .map((v) => [v.atributoId, v.valor]),
        ),
        padres: condiciones
          .filter((c) => c.opcionId === opcion.id)
          .flatMap((c) => {
            if (c.tipoDocumentalId) {
              const tipo = tiposPorId.get(c.tipoDocumentalId);
              return tipo
                ? [
                    {
                      opcionId: tipo.id,
                      campoClave: claveTipo,
                      codigo: tipo.codigo,
                    },
                  ]
                : [];
            }
            const padre = porId.get(c.opcionPadreId!);
            const campoClave = padre && claves.get(padre.campoId);
            return padre && campoClave
              ? [{ opcionId: padre.id, campoClave, codigo: padre.codigo }]
              : [];
          }),
      })),
    };
  }

  async create(
    dto: SaveCampoOpcionDto,
    user: AuditActor,
  ): Promise<CatCampoOpcion> {
    const siteId = dto.siteId?.trim() || null;
    await this.validar(dto, siteId);
    const saved = await this.opciones.save(
      this.opciones.create({
        campoId: dto.campoId,
        siteId,
        codigo: dto.codigo.trim(),
        valor: dto.valor.trim(),
        ...buildCreateAudit(user),
      }),
    );
    await this.guardarRelaciones(saved.id, dto, user);
    await this.registrar('CAMPO_OPCION_CREADA', saved, user);
    return saved;
  }

  /** El campo y el sitio de una opción no cambian al editarla. */
  async update(
    id: string,
    dto: SaveCampoOpcionDto,
    user: AuditActor,
  ): Promise<CatCampoOpcion> {
    const existing = await this.opciones.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Opción no encontrada.');
    await this.validar(
      { ...dto, campoId: existing.campoId },
      existing.siteId,
      id,
    );
    Object.assign(existing, {
      codigo: dto.codigo.trim(),
      valor: dto.valor.trim(),
      ...buildUpdateAudit(user),
    });
    const saved = await this.opciones.save(existing);
    await this.valores.delete({ opcionId: id });
    await this.condiciones.delete({ opcionId: id });
    await this.guardarRelaciones(id, dto, user);
    await this.registrar('CAMPO_OPCION_ACTUALIZADA', saved, user);
    return saved;
  }

  async remove(id: string, user: AuditActor): Promise<void> {
    const existing = await this.opciones.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Opción no encontrada.');
    await this.opciones.delete({ id });
    await this.registrar('CAMPO_OPCION_ELIMINADA', existing, user);
  }

  private async validar(
    dto: SaveCampoOpcionDto,
    siteId: string | null,
    id?: string,
  ): Promise<void> {
    const campo = await this.campos.findOne({ where: { id: dto.campoId } });
    if (!campo?.tipoControl.startsWith('SELECCION')) {
      throw new BadRequestException('El campo no admite opciones.');
    }

    const codigo = dto.codigo.trim();
    const repetidas = await this.opciones.find({
      where: { campoId: campo.id, codigo },
    });
    // Una opción global choca con cualquier sitio; una de sitio, con la suya y la global.
    if (
      repetidas.some(
        (o) => o.id !== id && (!siteId || !o.siteId || o.siteId === siteId),
      )
    ) {
      throw new ConflictException(`Ya existe una opción "${codigo}".`);
    }

    const definidos = await this.atributos.find({
      where: { campoId: campo.id },
    });
    for (const { atributoId, valor } of dto.atributos ?? []) {
      const atributo = definidos.find((a) => a.id === atributoId);
      if (!atributo) {
        throw new BadRequestException('El atributo no pertenece al campo.');
      }
      if (atributo.tipo === 'NUMERO' && valor && Number.isNaN(Number(valor))) {
        throw new BadRequestException(
          `"${atributo.etiqueta}" debe ser un número.`,
        );
      }
    }

    if (!dto.padres?.length) return;
    const [padres, tipos] = await Promise.all([
      this.opciones.find({ where: { id: In(dto.padres) } }),
      this.tipos.find({ where: { id: In(dto.padres) } }),
    ]);
    if (
      padres.length + tipos.length !== dto.padres.length ||
      tipos.some((t) => t.siteId && t.siteId !== siteId) ||
      padres.some((p) => p.campoId === campo.id) ||
      padres.some((p) => p.siteId && p.siteId !== siteId)
    ) {
      throw new BadRequestException('Condición no válida para esta opción.');
    }
    const [todas, condiciones] = await Promise.all([
      this.opciones.find(),
      this.condiciones.find(),
    ]);
    if (
      generaCiclo(
        campo.id,
        padres.map((p) => p.campoId),
        todas,
        condiciones,
      )
    ) {
      throw new BadRequestException(
        'La condición genera una dependencia circular entre campos.',
      );
    }
  }

  private async guardarRelaciones(
    opcionId: string,
    dto: SaveCampoOpcionDto,
    user: AuditActor,
  ): Promise<void> {
    const audit = buildCreateAudit(user);
    const valores = (dto.atributos ?? []).filter((a) => a.valor.trim());
    if (valores.length) {
      await this.valores.save(
        valores.map((a) =>
          this.valores.create({
            opcionId,
            atributoId: a.atributoId,
            valor: a.valor.trim(),
            ...audit,
          }),
        ),
      );
    }
    if (dto.padres?.length) {
      const tipos = await this.tipos.find({ where: { id: In(dto.padres) } });
      const esTipo = new Set(tipos.map((t) => t.id));
      await this.condiciones.save(
        dto.padres.map((padreId) =>
          this.condiciones.create({
            opcionId,
            opcionPadreId: esTipo.has(padreId) ? null : padreId,
            tipoDocumentalId: esTipo.has(padreId) ? padreId : null,
            ...audit,
          }),
        ),
      );
    }
  }

  private async registrar(
    accion: string,
    opcion: CatCampoOpcion,
    user: AuditActor,
  ): Promise<void> {
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion,
      recursoTipo: 'CATALOGO',
      recursoId: opcion.id,
      recursoNombre: `${opcion.codigo} — ${opcion.valor}`,
    });
  }
}
