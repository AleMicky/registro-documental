import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AlfrescoService } from '../../integrations/alfresco';
import { AuditoriaService } from '../auditoria';
import {
  Documento,
  DocumentoEstado,
} from '../documentos/entities/documento.entity';
import type {
  ApplyPlantillaDto,
  CreateAreaDto,
  CreateMetadatoCampoDto,
  CreatePlantillaDto,
  CreateTipoDocumentalDto,
  ListMetadatosCamposQueryDto,
  UpdateAreaDto,
  UpdateMetadatoCampoDto,
  UpdatePlantillaDto,
  UpdateTipoDocumentalDto,
} from './dto/catalogos.dto';
import { CatArea } from './entities/cat-area.entity';
import {
  CatMetadatoCampo,
  MetadatoTipoDato,
} from './entities/cat-metadato-campo.entity';
import {
  CatPlantillaCarpeta,
  type PlantillaCarpetaNodo,
} from './entities/cat-plantilla-carpeta.entity';
import {
  CatTipoDocumental,
  type DisposicionFinal,
} from './entities/cat-tipo-documental.entity';

export interface RetencionAlertaItem {
  documentoId: string;
  codigo: string | null;
  titulo: string;
  area: string | null;
  tipoDocumental: string;
  createdAt: string;
  fechaVencimiento: string;
  diasRestantes: number;
  estadoAlerta: 'VENCIDO' | 'PROXIMO';
  plazoRetencionAnios: number;
  disposicionFinal: DisposicionFinal | null;
}

export interface RetencionAlertasResponse {
  totalVencidos: number;
  totalProximos: number;
  items: RetencionAlertaItem[];
}

export interface ApplyPlantillaResult {
  plantillaId: string;
  plantillaNombre: string;
  targetFolderId: string;
  createdCount: number;
  skippedExistingCount: number;
  aclAppliedCount: number;
  folders: Array<{
    name: string;
    nodeId: string;
    status: 'created' | 'existing';
  }>;
}

@Injectable()
export class CatalogosService {
  private readonly logger = new Logger(CatalogosService.name);

  constructor(
    @InjectRepository(CatArea)
    private readonly areaRepo: Repository<CatArea>,
    @InjectRepository(CatTipoDocumental)
    private readonly tipoRepo: Repository<CatTipoDocumental>,
    @InjectRepository(CatPlantillaCarpeta)
    private readonly plantillaRepo: Repository<CatPlantillaCarpeta>,
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional()
    @InjectRepository(CatMetadatoCampo)
    private readonly metadatoCampoRepo?: Repository<CatMetadatoCampo>,
  ) {}

  // ==================== ÁREAS ====================

  async listAreas(soloActivos = false): Promise<CatArea[]> {
    return this.areaRepo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { orden: 'ASC', nombre: 'ASC' },
    });
  }

  async createArea(dto: CreateAreaDto, actor = 'admin'): Promise<CatArea> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();

    const existing = await this.areaRepo.findOne({
      where: [{ codigo }, { nombre }],
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe un área con el código "${codigo}" o el nombre "${nombre}".`,
      );
    }

    const entity = this.areaRepo.create({
      codigo,
      nombre,
      sigla: dto.sigla?.trim().toUpperCase() || null,
      descripcion: dto.descripcion?.trim() || null,
      activo: dto.activo ?? true,
      orden: dto.orden ?? 0,
    });

    const saved = await this.areaRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_AREA_CREADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
    });

    return saved;
  }

  async updateArea(
    id: string,
    dto: UpdateAreaDto,
    actor = 'admin',
  ): Promise<CatArea> {
    const area = await this.areaRepo.findOne({ where: { id } });
    if (!area) {
      throw new NotFoundException(`No se encontró el área con ID "${id}".`);
    }

    if (dto.nombre !== undefined) {
      const cleanNombre = dto.nombre.trim();
      if (cleanNombre !== area.nombre) {
        const dup = await this.areaRepo.findOne({
          where: { nombre: cleanNombre },
        });
        if (dup) {
          throw new ConflictException(
            `Ya existe otra área con el nombre "${cleanNombre}".`,
          );
        }
        area.nombre = cleanNombre;
      }
    }
    if (dto.sigla !== undefined) {
      area.sigla = dto.sigla.trim().toUpperCase() || null;
    }
    if (dto.descripcion !== undefined) {
      area.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.activo !== undefined) {
      area.activo = dto.activo;
    }
    if (dto.orden !== undefined) {
      area.orden = dto.orden;
    }

    const saved = await this.areaRepo.save(area);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_AREA_ACTUALIZADA',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
      detalle: { activo: saved.activo },
    });

    return saved;
  }

  async deleteArea(id: string, actor = 'admin'): Promise<void> {
    const area = await this.areaRepo.findOne({ where: { id } });
    if (!area) {
      throw new NotFoundException(`No se encontró el área con ID "${id}".`);
    }
    await this.areaRepo.remove(area);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_AREA_ELIMINADA',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: area.nombre,
    });
  }

  // ==================== TIPOS DOCUMENTALES Y RETENCIÓN ====================

  async listTiposDocumentales(soloActivos = false): Promise<CatTipoDocumental[]> {
    return this.tipoRepo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { nombre: 'ASC' },
    });
  }

  async createTipoDocumental(
    dto: CreateTipoDocumentalDto,
    actor = 'admin',
  ): Promise<CatTipoDocumental> {
    const codigo = dto.codigo.trim().toUpperCase();
    const nombre = dto.nombre.trim();

    const existing = await this.tipoRepo.findOne({
      where: [{ codigo }, { nombre }],
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe un tipo documental con código "${codigo}" o nombre "${nombre}".`,
      );
    }

    const entity = this.tipoRepo.create({
      codigo,
      nombre,
      prefijoCodigo: dto.prefijoCodigo?.trim().toUpperCase() || null,
      descripcion: dto.descripcion?.trim() || null,
      plazoRetencionAnios: dto.plazoRetencionAnios ?? null,
      disposicionFinal: dto.disposicionFinal ?? null,
      activo: dto.activo ?? true,
    });

    const saved = await this.tipoRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_TIPO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.codigo} - ${saved.nombre}`,
      detalle: {
        plazoRetencionAnios: saved.plazoRetencionAnios,
        disposicionFinal: saved.disposicionFinal,
      },
    });

    return saved;
  }

  async updateTipoDocumental(
    id: string,
    dto: UpdateTipoDocumentalDto,
    actor = 'admin',
  ): Promise<CatTipoDocumental> {
    const tipo = await this.tipoRepo.findOne({ where: { id } });
    if (!tipo) {
      throw new NotFoundException(
        `No se encontró el tipo documental con ID "${id}".`,
      );
    }

    if (dto.nombre !== undefined) {
      const cleanNombre = dto.nombre.trim();
      if (cleanNombre !== tipo.nombre) {
        const dup = await this.tipoRepo.findOne({
          where: { nombre: cleanNombre },
        });
        if (dup) {
          throw new ConflictException(
            `Ya existe otro tipo documental con el nombre "${cleanNombre}".`,
          );
        }
        tipo.nombre = cleanNombre;
      }
    }
    if (dto.prefijoCodigo !== undefined) {
      tipo.prefijoCodigo = dto.prefijoCodigo.trim().toUpperCase() || null;
    }
    if (dto.descripcion !== undefined) {
      tipo.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.plazoRetencionAnios !== undefined) {
      tipo.plazoRetencionAnios = dto.plazoRetencionAnios;
    }
    if (dto.disposicionFinal !== undefined) {
      tipo.disposicionFinal = dto.disposicionFinal;
    }
    if (dto.activo !== undefined) {
      tipo.activo = dto.activo;
    }

    const saved = await this.tipoRepo.save(tipo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_TIPO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
      detalle: {
        activo: saved.activo,
        plazoRetencionAnios: saved.plazoRetencionAnios,
        disposicionFinal: saved.disposicionFinal,
      },
    });

    return saved;
  }

  async deleteTipoDocumental(id: string, actor = 'admin'): Promise<void> {
    const tipo = await this.tipoRepo.findOne({ where: { id } });
    if (!tipo) {
      throw new NotFoundException(
        `No se encontró el tipo documental con ID "${id}".`,
      );
    }
    await this.tipoRepo.remove(tipo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_TIPO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: tipo.nombre,
    });
  }

  async sugerirCodigo(
    tipoCodigo: string,
  ): Promise<{ codigoSugerido: string; prefijo: string; anio: number }> {
    const cleanCode = tipoCodigo.trim().toUpperCase();
    const tipo = await this.tipoRepo.findOne({ where: { codigo: cleanCode } });
    const prefijo =
      tipo?.prefijoCodigo?.trim().toUpperCase() ||
      cleanCode.slice(0, 4) ||
      'DOC';
    const anio = new Date().getFullYear();
    const prefixPattern = `${prefijo}-${anio}-`;

    const existing = await this.documentoRepo
      .createQueryBuilder('doc')
      .select('doc.codigo', 'codigo')
      .where('doc.codigo LIKE :pattern', { pattern: `${prefixPattern}%` })
      .getRawMany<{ codigo: string }>();

    let maxSeq = 0;
    for (const row of existing) {
      const suffix = row.codigo?.slice(prefixPattern.length) ?? '';
      const num = Number.parseInt(suffix, 10);
      if (Number.isFinite(num) && num > maxSeq) {
        maxSeq = num;
      }
    }

    const nextSeq = String(maxSeq + 1).padStart(4, '0');
    return {
      codigoSugerido: `${prefixPattern}${nextSeq}`,
      prefijo,
      anio,
    };
  }

  async getRetencionAlertas(
    diasAnticipacion = 90,
  ): Promise<RetencionAlertasResponse> {
    const tiposConRetencion = await this.tipoRepo.find({
      where: { activo: true },
    });
    const retencionByCodigo = new Map<string, CatTipoDocumental>();
    for (const tipo of tiposConRetencion) {
      if (tipo.plazoRetencionAnios && tipo.plazoRetencionAnios > 0) {
        retencionByCodigo.set(tipo.codigo.toUpperCase(), tipo);
      }
    }

    if (retencionByCodigo.size === 0) {
      return { totalVencidos: 0, totalProximos: 0, items: [] };
    }

    const docs = await this.documentoRepo.find({
      where: { estado: DocumentoEstado.ACTIVO },
      order: { createdAt: 'ASC' },
    });

    const now = Date.now();
    const msPerDay = 86_400_000;
    const items: RetencionAlertaItem[] = [];

    for (const doc of docs) {
      const tipoKey = doc.tipoDocumental?.trim().toUpperCase();
      if (!tipoKey) continue;

      const tipo = retencionByCodigo.get(tipoKey);
      if (!tipo || !tipo.plazoRetencionAnios) continue;

      const createdDate = new Date(doc.createdAt);
      const expirationDate = new Date(createdDate);
      expirationDate.setFullYear(
        expirationDate.getFullYear() + tipo.plazoRetencionAnios,
      );

      const diasRestantes = Math.ceil((expirationDate.getTime() - now) / msPerDay);
      if (diasRestantes > diasAnticipacion) continue;

      items.push({
        documentoId: doc.id,
        codigo: doc.codigo,
        titulo: doc.titulo,
        area: doc.area,
        tipoDocumental: tipo.nombre,
        createdAt: createdDate.toISOString(),
        fechaVencimiento: expirationDate.toISOString(),
        diasRestantes,
        estadoAlerta: diasRestantes <= 0 ? 'VENCIDO' : 'PROXIMO',
        plazoRetencionAnios: tipo.plazoRetencionAnios,
        disposicionFinal: tipo.disposicionFinal,
      });
    }

    items.sort((a, b) => a.diasRestantes - b.diasRestantes);

    return {
      totalVencidos: items.filter((i) => i.estadoAlerta === 'VENCIDO').length,
      totalProximos: items.filter((i) => i.estadoAlerta === 'PROXIMO').length,
      items,
    };
  }

  // ==================== PLANTILLAS DE CARPETAS ====================

  async listPlantillas(soloActivos = false): Promise<CatPlantillaCarpeta[]> {
    return this.plantillaRepo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { nombre: 'ASC' },
    });
  }

  async createPlantilla(
    dto: CreatePlantillaDto,
    actor = 'admin',
  ): Promise<CatPlantillaCarpeta> {
    const nombre = dto.nombre.trim();
    const existing = await this.plantillaRepo.findOne({ where: { nombre } });
    if (existing) {
      throw new ConflictException(
        `Ya existe una plantilla con el nombre "${nombre}".`,
      );
    }

    const entity = this.plantillaRepo.create({
      nombre,
      descripcion: dto.descripcion?.trim() || null,
      estructura: dto.estructura,
      activo: dto.activo ?? true,
    });

    const saved = await this.plantillaRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PLANTILLA_CREADA',
      recursoTipo: 'PLANTILLA',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
    });

    return saved;
  }

  async updatePlantilla(
    id: string,
    dto: UpdatePlantillaDto,
    actor = 'admin',
  ): Promise<CatPlantillaCarpeta> {
    const plantilla = await this.plantillaRepo.findOne({ where: { id } });
    if (!plantilla) {
      throw new NotFoundException(
        `No se encontró la plantilla con ID "${id}".`,
      );
    }

    if (dto.nombre !== undefined) {
      const cleanNombre = dto.nombre.trim();
      if (cleanNombre !== plantilla.nombre) {
        const dup = await this.plantillaRepo.findOne({
          where: { nombre: cleanNombre },
        });
        if (dup) {
          throw new ConflictException(
            `Ya existe otra plantilla con el nombre "${cleanNombre}".`,
          );
        }
        plantilla.nombre = cleanNombre;
      }
    }
    if (dto.descripcion !== undefined) {
      plantilla.descripcion = dto.descripcion.trim() || null;
    }
    if (dto.estructura !== undefined) {
      plantilla.estructura = dto.estructura;
    }
    if (dto.activo !== undefined) {
      plantilla.activo = dto.activo;
    }

    const saved = await this.plantillaRepo.save(plantilla);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PLANTILLA_ACTUALIZADA',
      recursoTipo: 'PLANTILLA',
      recursoId: saved.id,
      recursoNombre: saved.nombre,
    });

    return saved;
  }

  async deletePlantilla(id: string, actor = 'admin'): Promise<void> {
    const plantilla = await this.plantillaRepo.findOne({ where: { id } });
    if (!plantilla) {
      throw new NotFoundException(
        `No se encontró la plantilla con ID "${id}".`,
      );
    }
    await this.plantillaRepo.remove(plantilla);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PLANTILLA_ELIMINADA',
      recursoTipo: 'PLANTILLA',
      recursoId: id,
      recursoNombre: plantilla.nombre,
    });
  }

  async applyPlantilla(
    id: string,
    dto: ApplyPlantillaDto,
    actor = 'admin',
  ): Promise<ApplyPlantillaResult> {
    const plantilla = await this.plantillaRepo.findOne({ where: { id } });
    if (!plantilla) {
      throw new NotFoundException(
        `No se encontró la plantilla con ID "${id}".`,
      );
    }

    const result: ApplyPlantillaResult = {
      plantillaId: plantilla.id,
      plantillaNombre: plantilla.nombre,
      targetFolderId: dto.targetFolderId.trim(),
      createdCount: 0,
      skippedExistingCount: 0,
      aclAppliedCount: 0,
      folders: [],
    };

    await this.applyNodesRecursive(
      dto.targetFolderId.trim(),
      plantilla.estructura ?? [],
      result,
    );

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'PLANTILLA_APLICADA',
      recursoTipo: 'PLANTILLA',
      recursoId: plantilla.id,
      recursoNombre: plantilla.nombre,
      detalle: {
        targetFolderId: result.targetFolderId,
        createdCount: result.createdCount,
        skippedExistingCount: result.skippedExistingCount,
        aclAppliedCount: result.aclAppliedCount,
      },
    });

    return result;
  }

  private async applyNodesRecursive(
    parentId: string,
    nodes: PlantillaCarpetaNodo[],
    result: ApplyPlantillaResult,
  ): Promise<void> {
    if (nodes.length === 0) return;

    const existingChildren = await this.alfrescoService
      .listChildren(parentId, { where: '(isFolder=true)', maxItems: 200 })
      .catch(() => ({ items: [] }));

    const existingByName = new Map(
      existingChildren.items.map((item) => [item.name.toLowerCase(), item]),
    );

    for (const nodeDef of nodes) {
      const cleanName = nodeDef.name.trim();
      if (!cleanName) continue;

      let folderId: string;
      const existing = existingByName.get(cleanName.toLowerCase());

      if (existing) {
        folderId = existing.id;
        result.skippedExistingCount += 1;
        result.folders.push({
          name: cleanName,
          nodeId: folderId,
          status: 'existing',
        });
      } else {
        try {
          const created = await this.alfrescoService.createFolder({
            parentId,
            name: cleanName,
            title: nodeDef.title?.trim(),
            description: nodeDef.description?.trim(),
            autoRename: false,
          });
          folderId = created.id;
          result.createdCount += 1;
          result.folders.push({
            name: cleanName,
            nodeId: folderId,
            status: 'created',
          });
        } catch (error) {
          this.logger.warn(
            `No se pudo crear carpeta "${cleanName}" en ${parentId}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          continue;
        }
      }

      if (
        nodeDef.breakInheritance !== undefined ||
        (nodeDef.permissions && nodeDef.permissions.length > 0)
      ) {
        try {
          await this.alfrescoService.updateNodePermissions(folderId, {
            isInheritanceEnabled:
              nodeDef.breakInheritance !== undefined
                ? !nodeDef.breakInheritance
                : undefined,
            locallySet: nodeDef.permissions,
          });
          result.aclAppliedCount += 1;
        } catch (error) {
          this.logger.warn(
            `No se pudieron aplicar permisos ACL de plantilla a "${cleanName}": ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }

      if (nodeDef.children && nodeDef.children.length > 0) {
        await this.applyNodesRecursive(folderId, nodeDef.children, result);
      }
    }
  }

  // ==================== METADATOS DINÁMICOS ====================

  private getMetadatoRepo(): Repository<CatMetadatoCampo> {
    if (!this.metadatoCampoRepo) {
      throw new Error('CatMetadatoCampo repository no configurado.');
    }
    return this.metadatoCampoRepo;
  }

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

  async listMetadatosCampos(
    query: ListMetadatosCamposQueryDto = {},
  ): Promise<CatMetadatoCampo[]> {
    const repo = this.getMetadatoRepo();
    let resolvedTipoId = query.tipoDocumentalId ?? null;

    if (!resolvedTipoId && query.tipoDocumentalCodigo?.trim()) {
      const tipo = await this.tipoRepo.findOne({
        where: { codigo: query.tipoDocumentalCodigo.trim().toUpperCase() },
      });
      resolvedTipoId = tipo?.id ?? '__NOT_FOUND__';
    }

    const qb = repo
      .createQueryBuilder('campo')
      .leftJoinAndSelect('campo.tipoDocumental', 'tipo')
      .orderBy('CASE WHEN campo.tipo_documental_id IS NULL THEN 0 ELSE 1 END', 'ASC')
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
    const repo = this.getMetadatoRepo();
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

    const duplicate = await repo.findOne({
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

    const entity = repo.create({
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

    const saved = await repo.save(entity);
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

    const hydrated = await repo.findOne({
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
    const repo = this.getMetadatoRepo();
    const campo = await repo.findOne({ where: { id } });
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
        const dup = await repo.findOne({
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

    const saved = await repo.save(campo);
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

    const hydrated = await repo.findOne({
      where: { id: saved.id },
      relations: { tipoDocumental: true },
    });
    return hydrated ?? saved;
  }

  async deleteMetadatoCampo(id: string, actor = 'admin'): Promise<void> {
    const repo = this.getMetadatoRepo();
    const campo = await repo.findOne({ where: { id } });
    if (!campo) {
      throw new NotFoundException(
        `No se encontró el campo de metadato con ID "${id}".`,
      );
    }
    await repo.remove(campo);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_METADATO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: `${campo.clave} (${campo.etiqueta})`,
    });
  }

  private scalarToString(value: unknown): string | null {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    return null;
  }

  async validarYNormalizarMetadatos(
    tipoDocumentalCodigo: string | null | undefined,
    rawMetadatos: Record<string, unknown> | undefined,
    existingMetadatos: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> {
    if (!this.metadatoCampoRepo) {
      return rawMetadatos ?? existingMetadatos;
    }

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
      if (!camposPorClave.has(key) && val !== undefined && val !== null && val !== '') {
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
