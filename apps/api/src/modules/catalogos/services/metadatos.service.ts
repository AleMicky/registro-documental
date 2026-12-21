import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateMetadatoCampoDto,
  ListMetadatosCamposQueryDto,
  UpdateMetadatoCampoDto,
} from '../dto/metadatos.dto';
import {
  CatMetadatoCampo,
  MetadatoTipoDato,
} from '../entities/cat-metadato-campo.entity';
import { CatTipoDocumental } from '../entities/cat-tipo-documental.entity';

@Injectable()
export class MetadatosService {
  constructor(
    @InjectRepository(CatMetadatoCampo)
    private readonly metadatoCampoRepo: Repository<CatMetadatoCampo>,
    @InjectRepository(CatTipoDocumental)
    private readonly tipoRepo: Repository<CatTipoDocumental>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  private normalizeOpciones(opciones?: string[]): string[] {
    if (!opciones) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of opciones) {
      const clean = raw.trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        result.push(clean);
      }
    }
    return result;
  }

  private scalarToString(value: unknown): string | null {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return null;
  }

  async listMetadatosCampos(
    query: ListMetadatosCamposQueryDto = {},
  ): Promise<CatMetadatoCampo[]> {
    let resolvedTipoId = query.tipoDocumentalId ?? null;

    if (!resolvedTipoId && query.tipoDocumentalCodigo?.trim()) {
      const tipo = await this.tipoRepo.findOne({
        where: { codigo: query.tipoDocumentalCodigo.trim().toUpperCase() },
      });
      resolvedTipoId = tipo?.id ?? '__NOT_FOUND__';
    }

    const qb = this.metadatoCampoRepo
      .createQueryBuilder('campo')
      .leftJoinAndSelect('campo.tipoDocumental', 'tipo')
      .orderBy(
        'CASE WHEN campo.tipo_documental_id IS NULL THEN 0 ELSE 1 END',
        'ASC',
      )
      .addOrderBy('campo.orden', 'ASC')
      .addOrderBy('campo.etiqueta', 'ASC');

    if (query.soloActivos) {
      qb.andWhere('campo.activo = :activo', { activo: true });
    }
    if (query.soloFiltrables) {
      qb.andWhere('campo.filtrable = :filtrable', { filtrable: true });
    }

    if (resolvedTipoId === '__NOT_FOUND__') {
      if (query.incluirGlobales ?? true) {
        qb.andWhere('campo.tipo_documental_id IS NULL');
      } else {
        return [];
      }
    } else if (resolvedTipoId) {
      if (query.incluirGlobales ?? true) {
        qb.andWhere(
          '(campo.tipo_documental_id IS NULL OR campo.tipo_documental_id = :tipoId)',
          { tipoId: resolvedTipoId },
        );
      } else {
        qb.andWhere('campo.tipo_documental_id = :tipoId', {
          tipoId: resolvedTipoId,
        });
      }
    } else if (query.incluirGlobales === false) {
      qb.andWhere('campo.tipo_documental_id IS NOT NULL');
    }

    return qb.getMany();
  }

  async createMetadatoCampo(
    dto: CreateMetadatoCampoDto,
    actor = 'admin',
  ): Promise<CatMetadatoCampo> {
    const clave = dto.clave.trim().toLowerCase();
    const etiqueta = dto.etiqueta.trim();
    const tipoDocumentalId = dto.tipoDocumentalId ?? null;

    if (tipoDocumentalId) {
      const tipo = await this.tipoRepo.findOne({
        where: { id: tipoDocumentalId },
      });
      if (!tipo) {
        throw new NotFoundException(
          `No se encontró el tipo documental con ID "${tipoDocumentalId}".`,
        );
      }
    }

    const opciones = this.normalizeOpciones(dto.opciones);
    if (dto.tipoDato === MetadatoTipoDato.SELECCION && opciones.length === 0) {
      throw new BadRequestException(
        'Los campos de tipo SELECCION deben incluir al menos una opción permitida.',
      );
    }

    const duplicate = await this.metadatoCampoRepo.findOne({
      where: {
        clave,
        tipoDocumentalId: tipoDocumentalId ?? IsNull(),
      },
    });
    if (duplicate) {
      throw new ConflictException(
        `Ya existe un campo de metadato con clave "${clave}" en este ámbito.`,
      );
    }

    const entity = this.metadatoCampoRepo.create({
      tipoDocumentalId,
      clave,
      etiqueta,
      descripcion: dto.descripcion?.trim() || null,
      tipoDato: dto.tipoDato,
      opciones: dto.tipoDato === MetadatoTipoDato.SELECCION ? opciones : [],
      obligatorio: dto.obligatorio ?? false,
      filtrable: dto.filtrable ?? true,
      visibleEnTabla: dto.visibleEnTabla ?? false,
      orden: dto.orden ?? 0,
      activo: dto.activo ?? true,
    });

    const saved = await this.metadatoCampoRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_METADATO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.clave} (${saved.etiqueta})`,
      detalle: {
        tipoDocumentalId: saved.tipoDocumentalId,
        tipoDato: saved.tipoDato,
        obligatorio: saved.obligatorio,
      },
    });

    const hydrated = await this.metadatoCampoRepo.findOne({
      where: { id: saved.id },
      relations: { tipoDocumental: true },
    });
    return hydrated ?? saved;
  }

  async updateMetadatoCampo(
    id: string,
    dto: UpdateMetadatoCampoDto,
    actor = 'admin',
  ): Promise<CatMetadatoCampo> {
    const campo = await this.metadatoCampoRepo.findOne({ where: { id } });
    if (!campo) {
      throw new NotFoundException(
        `No se encontró el campo de metadato con ID "${id}".`,
      );
    }

    if (dto.tipoDocumentalId !== undefined) {
      const nextTipoId = dto.tipoDocumentalId ?? null;
      if (nextTipoId !== campo.tipoDocumentalId) {
        if (nextTipoId) {
          const tipo = await this.tipoRepo.findOne({
            where: { id: nextTipoId },
          });
          if (!tipo) {
            throw new NotFoundException(
              `No se encontró el tipo documental con ID "${nextTipoId}".`,
            );
          }
        }
        const dup = await this.metadatoCampoRepo.findOne({
          where: {
            clave: campo.clave,
            tipoDocumentalId: nextTipoId ?? IsNull(),
          },
        });
        if (dup && dup.id !== campo.id) {
          throw new ConflictException(
            `Ya existe un campo con clave "${campo.clave}" en el ámbito seleccionado.`,
          );
        }
        campo.tipoDocumentalId = nextTipoId;
      }
    }

    if (dto.etiqueta !== undefined) {
      campo.etiqueta = dto.etiqueta.trim();
    }
    if (dto.descripcion !== undefined) {
      campo.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.tipoDato !== undefined) {
      campo.tipoDato = dto.tipoDato;
    }
    if (dto.opciones !== undefined) {
      campo.opciones = this.normalizeOpciones(dto.opciones);
    }
    if (campo.tipoDato !== MetadatoTipoDato.SELECCION) {
      campo.opciones = [];
    } else if (!campo.opciones || campo.opciones.length === 0) {
      throw new BadRequestException(
        'Los campos de tipo SELECCION deben incluir al menos una opción permitida.',
      );
    }

    if (dto.obligatorio !== undefined) campo.obligatorio = dto.obligatorio;
    if (dto.filtrable !== undefined) campo.filtrable = dto.filtrable;
    if (dto.visibleEnTabla !== undefined) {
      campo.visibleEnTabla = dto.visibleEnTabla;
    }
    if (dto.orden !== undefined) campo.orden = dto.orden;
    if (dto.activo !== undefined) campo.activo = dto.activo;

    const saved = await this.metadatoCampoRepo.save(campo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_METADATO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.clave} (${saved.etiqueta})`,
      detalle: {
        activo: saved.activo,
        obligatorio: saved.obligatorio,
        tipoDato: saved.tipoDato,
      },
    });

    const hydrated = await this.metadatoCampoRepo.findOne({
      where: { id: saved.id },
      relations: { tipoDocumental: true },
    });
    return hydrated ?? saved;
  }

  async deleteMetadatoCampo(id: string, actor = 'admin'): Promise<void> {
    const campo = await this.metadatoCampoRepo.findOne({ where: { id } });
    if (!campo) {
      throw new NotFoundException(
        `No se encontró el campo de metadato con ID "${id}".`,
      );
    }
    await this.metadatoCampoRepo.remove(campo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_METADATO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: `${campo.clave} (${campo.etiqueta})`,
    });
  }

  async validarYNormalizarMetadatos(
    tipoDocumentalCodigo: string | null | undefined,
    rawMetadatos: Record<string, unknown> | undefined,
    existingMetadatos: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    const camposActivos = await this.listMetadatosCampos({
      tipoDocumentalCodigo: tipoDocumentalCodigo?.trim() || undefined,
      soloActivos: true,
      incluirGlobales: true,
    });

    // Si un tipo documental define la misma clave que un campo global, prevalece el específico del tipo.
    const camposPorClave = new Map<string, CatMetadatoCampo>();
    for (const campo of camposActivos) {
      const existing = camposPorClave.get(campo.clave);
      if (!existing || campo.tipoDocumentalId !== null) {
        camposPorClave.set(campo.clave, campo);
      }
    }

    const source: Record<string, unknown> =
      rawMetadatos !== undefined ? rawMetadatos : existingMetadatos;

    const normalized: Record<string, unknown> = {};

    // Preservar valores históricos de claves no gestionadas actualmente (ej. campos desactivados)
    for (const [key, val] of Object.entries(existingMetadatos)) {
      if (
        !camposPorClave.has(key) &&
        val !== undefined &&
        val !== null &&
        val !== ''
      ) {
        normalized[key] = val;
      }
    }

    const errors: string[] = [];

    for (const campo of camposPorClave.values()) {
      const rawValue = source[campo.clave];
      const isEmpty =
        rawValue === undefined ||
        rawValue === null ||
        (typeof rawValue === 'string' && rawValue.trim() === '');

      if (isEmpty) {
        if (campo.obligatorio && campo.tipoDato !== MetadatoTipoDato.BOOLEANO) {
          errors.push(`El metadato "${campo.etiqueta}" es obligatorio.`);
        }
        continue;
      }

      switch (campo.tipoDato) {
        case MetadatoTipoDato.TEXTO:
        case MetadatoTipoDato.TEXTAREA: {
          const strVal = this.scalarToString(rawValue);
          if (strVal === null) {
            errors.push(
              `El metadato "${campo.etiqueta}" debe ser un texto válido.`,
            );
          } else if (strVal.length > 2000) {
            errors.push(
              `El metadato "${campo.etiqueta}" excede el límite de 2000 caracteres.`,
            );
          } else {
            normalized[campo.clave] = strVal;
          }
          break;
        }
        case MetadatoTipoDato.NUMERO:
        case MetadatoTipoDato.MONEDA: {
          const scalar = this.scalarToString(rawValue);
          const numVal =
            typeof rawValue === 'number'
              ? rawValue
              : scalar !== null
                ? Number(scalar.replace(/,/g, '.'))
                : Number.NaN;
          if (!Number.isFinite(numVal)) {
            errors.push(
              `El metadato "${campo.etiqueta}" debe ser un valor numérico válido.`,
            );
          } else {
            normalized[campo.clave] = numVal;
          }
          break;
        }
        case MetadatoTipoDato.FECHA: {
          const dateStr = this.scalarToString(rawValue) ?? '';
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            errors.push(
              `El metadato "${campo.etiqueta}" debe tener formato de fecha YYYY-MM-DD.`,
            );
          } else {
            const parsed = new Date(`${dateStr}T00:00:00Z`);
            if (Number.isNaN(parsed.getTime())) {
              errors.push(
                `El metadato "${campo.etiqueta}" no es una fecha válida.`,
              );
            } else {
              normalized[campo.clave] = dateStr;
            }
          }
          break;
        }
        case MetadatoTipoDato.BOOLEANO: {
          if (typeof rawValue === 'boolean') {
            normalized[campo.clave] = rawValue;
          } else if (rawValue === 'true' || rawValue === '1') {
            normalized[campo.clave] = true;
          } else if (rawValue === 'false' || rawValue === '0') {
            normalized[campo.clave] = false;
          } else {
            errors.push(
              `El metadato "${campo.etiqueta}" debe ser Sí o No (booleano).`,
            );
          }
          break;
        }
        case MetadatoTipoDato.SELECCION: {
          const strVal = this.scalarToString(rawValue);
          if (strVal === null) {
            errors.push(
              `El metadato "${campo.etiqueta}" debe ser una opción válida.`,
            );
          } else if (
            Array.isArray(campo.opciones) &&
            campo.opciones.length > 0 &&
            !campo.opciones.includes(strVal)
          ) {
            errors.push(
              `El valor "${strVal}" no es una opción válida para "${campo.etiqueta}".`,
            );
          } else {
            normalized[campo.clave] = strVal;
          }
          break;
        }
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors.join(' '));
    }

    return normalized;
  }
}
