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
  AjustarContadorCorrelativoDto,
  ApplyPlantillaDto,
  CreateAreaDto,
  CreateCorrelativoSerieDto,
  CreateMetadatoCampoDto,
  CreatePlantillaDto,
  CreateTipoDocumentalDto,
  ListMetadatosCamposQueryDto,
  PreviewCorrelativoQueryDto,
  UpdateAreaDto,
  UpdateCorrelativoSerieDto,
  UpdateMetadatoCampoDto,
  UpdatePlantillaDto,
  UpdateTipoDocumentalDto,
} from './dto/catalogos.dto';
import { CatArea } from './entities/cat-area.entity';
import { CatCorrelativoContador } from './entities/cat-correlativo-contador.entity';
import {
  CatCorrelativoSerie,
  CorrelativoEntidad,
  CorrelativoReinicio,
} from './entities/cat-correlativo-serie.entity';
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

export interface CorrelativoSerieWithCounter extends CatCorrelativoSerie {
  periodoActual: number;
  ultimoNumero: number;
  proximoNumero: number;
  proximoCodigo: string;
}

export interface CorrelativoPreviewResponse {
  hasSerie: boolean;
  serieId: string | null;
  serieNombre: string | null;
  formato: string | null;
  proximoCodigo: string | null;
  autoAsignar: boolean;
  permitirManual: boolean;
}

export interface CorrelativoEmitResult {
  serieId: string;
  serieNombre: string;
  codigo: string;
  numero: number;
  periodo: number;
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
    @Optional()
    @InjectRepository(CatCorrelativoSerie)
    private readonly correlativoSerieRepo?: Repository<CatCorrelativoSerie>,
    @Optional()
    @InjectRepository(CatCorrelativoContador)
    private readonly correlativoContadorRepo?: Repository<CatCorrelativoContador>,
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
    const anio = new Date().getFullYear();

    if (this.correlativoSerieRepo && this.correlativoContadorRepo) {
      const preview = await this.previewCorrelativo({
        entidad: CorrelativoEntidad.DOCUMENTO,
        tipoDocumental: cleanCode,
      });
      if (preview.hasSerie && preview.proximoCodigo) {
        const tipo = await this.tipoRepo.findOne({ where: { codigo: cleanCode } });
        return {
          codigoSugerido: preview.proximoCodigo,
          prefijo: tipo?.prefijoCodigo?.trim().toUpperCase() || cleanCode.slice(0, 4) || 'DOC',
          anio,
        };
      }
    }

    const tipo = await this.tipoRepo.findOne({ where: { codigo: cleanCode } });
    const prefijo =
      tipo?.prefijoCodigo?.trim().toUpperCase() ||
      cleanCode.slice(0, 4) ||
      'DOC';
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

  // ==================== CORRELATIVOS INSTITUCIONALES ====================

  private getCorrelativoRepos(): {
    serieRepo: Repository<CatCorrelativoSerie>;
    contadorRepo: Repository<CatCorrelativoContador>;
  } {
    if (!this.correlativoSerieRepo || !this.correlativoContadorRepo) {
      throw new Error('Repositorios de correlativos no configurados.');
    }
    return {
      serieRepo: this.correlativoSerieRepo,
      contadorRepo: this.correlativoContadorRepo,
    };
  }

  private resolvePeriodo(reinicio: CorrelativoReinicio, now = new Date()): number {
    return reinicio === CorrelativoReinicio.ANUAL ? now.getFullYear() : 0;
  }

  formatCorrelativo(
    formato: string,
    params: {
      prefijo: string;
      sigla?: string | null;
      anio: number;
      mes: number;
      seq: number;
    },
  ): string {
    const cleanPrefijo = params.prefijo.trim().toUpperCase();
    const cleanSigla = params.sigla?.trim().toUpperCase() ?? '';
    const mesStr = String(params.mes).padStart(2, '0');

    let result = formato
      .replace(/\{PREFIJO\}/g, cleanPrefijo)
      .replace(/\{SIGLA\}/g, cleanSigla)
      .replace(/\{ANIO\}/g, String(params.anio))
      .replace(/\{MES\}/g, mesStr)
      .replace(/\{SEQ(?::([2-8]))?\}/g, (_match, digits?: string) => {
        const pad = digits ? Number(digits) : 4;
        return String(params.seq).padStart(pad, '0');
      });

    // Limpiar separadores duplicados o sobrantes si {SIGLA} estaba vacío
    result = result
      .replace(/-{2,}/g, '-')
      .replace(/\/{2,}/g, '/')
      .replace(/^-+|-+$/g, '')
      .replace(/^\/+|\/+$/g, '');

    return result;
  }

  private async resolveMatchingSerie(params: {
    entidad: CorrelativoEntidad;
    tipoDocumental?: string | null;
    area?: string | null;
  }): Promise<{ serie: CatCorrelativoSerie | null; areaSigla: string | null }> {
    const { serieRepo } = this.getCorrelativoRepos();

    let tipoId: string | null = null;
    if (
      params.entidad === CorrelativoEntidad.DOCUMENTO &&
      params.tipoDocumental?.trim()
    ) {
      const cleanTipo = params.tipoDocumental.trim().toUpperCase();
      const tipo = await this.tipoRepo.findOne({ where: { codigo: cleanTipo } });
      tipoId = tipo?.id ?? null;
    }

    let areaEntity: CatArea | null = null;
    if (params.area?.trim()) {
      const cleanArea = params.area.trim();
      areaEntity = await this.areaRepo.findOne({
        where: [
          { nombre: cleanArea },
          { codigo: cleanArea.toUpperCase() },
        ],
      });
    }

    const activeSeries = await serieRepo.find({
      where: { entidad: params.entidad, activo: true },
      relations: { tipoDocumental: true, area: true },
    });

    if (activeSeries.length === 0) {
      return { serie: null, areaSigla: areaEntity?.sigla ?? null };
    }

    const areaId = areaEntity?.id ?? null;

    // Prioridad: (Tipo+Área) > (Tipo+Global) > (Global+Área) > (Global+Global)
    const match =
      (tipoId && areaId
        ? activeSeries.find(
            (s) => s.tipoDocumentalId === tipoId && s.areaId === areaId,
          )
        : undefined) ??
      (tipoId
        ? activeSeries.find(
            (s) => s.tipoDocumentalId === tipoId && s.areaId === null,
          )
        : undefined) ??
      (areaId
        ? activeSeries.find(
            (s) => s.tipoDocumentalId === null && s.areaId === areaId,
          )
        : undefined) ??
      activeSeries.find(
        (s) => s.tipoDocumentalId === null && s.areaId === null,
      ) ??
      null;

    return {
      serie: match,
      areaSigla: areaEntity?.sigla ?? match?.area?.sigla ?? null,
    };
  }

  private toCorrelativoSerieWithCounter(
    serie: CatCorrelativoSerie,
    stats: {
      periodoActual: number;
      ultimoNumero: number;
      proximoNumero: number;
      proximoCodigo: string;
    },
  ): CorrelativoSerieWithCounter {
    return {
      id: serie.id,
      nombre: serie.nombre,
      entidad: serie.entidad,
      tipoDocumentalId: serie.tipoDocumentalId,
      tipoDocumental: serie.tipoDocumental,
      areaId: serie.areaId,
      area: serie.area,
      prefijo: serie.prefijo,
      formato: serie.formato,
      reinicio: serie.reinicio,
      numeroInicial: serie.numeroInicial,
      autoAsignar: serie.autoAsignar,
      permitirManual: serie.permitirManual,
      activo: serie.activo,
      createdAt: serie.createdAt,
      updatedAt: serie.updatedAt,
      ...stats,
    };
  }

  async listCorrelativosSeries(): Promise<CorrelativoSerieWithCounter[]> {
    const { serieRepo, contadorRepo } = this.getCorrelativoRepos();
    const series = await serieRepo.find({
      relations: { tipoDocumental: true, area: true },
      order: { entidad: 'ASC', nombre: 'ASC' },
    });

    const now = new Date();
    const anio = now.getFullYear();
    const mes = now.getMonth() + 1;

    const contadores = await contadorRepo.find();
    const counterByKey = new Map<string, number>();
    for (const c of contadores) {
      counterByKey.set(`${c.serieId}:${c.periodo}`, c.ultimoNumero);
    }

    return series.map((serie) => {
      const periodoActual = this.resolvePeriodo(serie.reinicio, now);
      const existingCounter = counterByKey.get(`${serie.id}:${periodoActual}`);
      const ultimoNumero = existingCounter ?? 0;
      const proximoNumero =
        existingCounter !== undefined ? existingCounter + 1 : serie.numeroInicial;

      const proximoCodigo = this.formatCorrelativo(serie.formato, {
        prefijo: serie.prefijo,
        sigla: serie.area?.sigla ?? null,
        anio,
        mes,
        seq: proximoNumero,
      });

      return this.toCorrelativoSerieWithCounter(serie, {
        periodoActual,
        ultimoNumero,
        proximoNumero,
        proximoCodigo,
      });
    });
  }

  async createCorrelativoSerie(
    dto: CreateCorrelativoSerieDto,
    actor = 'admin',
  ): Promise<CorrelativoSerieWithCounter> {
    const { serieRepo } = this.getCorrelativoRepos();
    const tipoDocumentalId =
      dto.entidad === CorrelativoEntidad.EXPEDIENTE
        ? null
        : (dto.tipoDocumentalId ?? null);
    const areaId = dto.areaId ?? null;

    if (tipoDocumentalId) {
      const tipo = await this.tipoRepo.findOne({ where: { id: tipoDocumentalId } });
      if (!tipo) {
        throw new NotFoundException(
          `No se encontró el tipo documental con ID "${tipoDocumentalId}".`,
        );
      }
    }
    if (areaId) {
      const area = await this.areaRepo.findOne({ where: { id: areaId } });
      if (!area) {
        throw new NotFoundException(`No se encontró el área con ID "${areaId}".`);
      }
    }

    const dup = await serieRepo.findOne({
      where: {
        entidad: dto.entidad,
        tipoDocumentalId: tipoDocumentalId ?? IsNull(),
        areaId: areaId ?? IsNull(),
      },
    });
    if (dup) {
      throw new ConflictException(
        'Ya existe una serie correlativa configurada para exactamente esa combinación de entidad, tipo documental y área.',
      );
    }

    const entity = serieRepo.create({
      nombre: dto.nombre.trim(),
      entidad: dto.entidad,
      tipoDocumentalId,
      areaId,
      prefijo: dto.prefijo.trim().toUpperCase(),
      formato: dto.formato.trim(),
      reinicio: dto.reinicio ?? CorrelativoReinicio.ANUAL,
      numeroInicial: dto.numeroInicial ?? 1,
      autoAsignar: dto.autoAsignar ?? true,
      permitirManual: dto.permitirManual ?? true,
      activo: dto.activo ?? true,
    });

    const saved = await serieRepo.save(entity);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.nombre} (${saved.formato})`,
      detalle: {
        entidad: saved.entidad,
        prefijo: saved.prefijo,
        reinicio: saved.reinicio,
      },
    });

    const list = await this.listCorrelativosSeries();
    const hydrated = list.find((s) => s.id === saved.id);
    if (hydrated) return hydrated;

    const now = new Date();
    const periodoActual = this.resolvePeriodo(saved.reinicio, now);
    return this.toCorrelativoSerieWithCounter(saved, {
      periodoActual,
      ultimoNumero: 0,
      proximoNumero: saved.numeroInicial,
      proximoCodigo: this.formatCorrelativo(saved.formato, {
        prefijo: saved.prefijo,
        anio: now.getFullYear(),
        mes: now.getMonth() + 1,
        seq: saved.numeroInicial,
      }),
    });
  }

  async updateCorrelativoSerie(
    id: string,
    dto: UpdateCorrelativoSerieDto,
    actor = 'admin',
  ): Promise<CorrelativoSerieWithCounter> {
    const { serieRepo } = this.getCorrelativoRepos();
    const serie = await serieRepo.findOne({ where: { id } });
    if (!serie) {
      throw new NotFoundException(
        `No se encontró la serie correlativa con ID "${id}".`,
      );
    }

    const nextTipoId =
      serie.entidad === CorrelativoEntidad.EXPEDIENTE
        ? null
        : dto.tipoDocumentalId !== undefined
          ? (dto.tipoDocumentalId ?? null)
          : serie.tipoDocumentalId;
    const nextAreaId =
      dto.areaId !== undefined ? (dto.areaId ?? null) : serie.areaId;

    if (nextTipoId !== serie.tipoDocumentalId || nextAreaId !== serie.areaId) {
      if (nextTipoId) {
        const tipo = await this.tipoRepo.findOne({ where: { id: nextTipoId } });
        if (!tipo) {
          throw new NotFoundException(
            `No se encontró el tipo documental con ID "${nextTipoId}".`,
          );
        }
      }
      if (nextAreaId) {
        const area = await this.areaRepo.findOne({ where: { id: nextAreaId } });
        if (!area) {
          throw new NotFoundException(
            `No se encontró el área con ID "${nextAreaId}".`,
          );
        }
      }
      const dup = await serieRepo.findOne({
        where: {
          entidad: serie.entidad,
          tipoDocumentalId: nextTipoId ?? IsNull(),
          areaId: nextAreaId ?? IsNull(),
        },
      });
      if (dup && dup.id !== serie.id) {
        throw new ConflictException(
          'Ya existe otra serie correlativa para esa combinación de ámbito.',
        );
      }
      serie.tipoDocumentalId = nextTipoId;
      serie.areaId = nextAreaId;
    }

    if (dto.nombre !== undefined) serie.nombre = dto.nombre.trim();
    if (dto.prefijo !== undefined) {
      serie.prefijo = dto.prefijo.trim().toUpperCase();
    }
    if (dto.formato !== undefined) serie.formato = dto.formato.trim();
    if (dto.reinicio !== undefined) serie.reinicio = dto.reinicio;
    if (dto.numeroInicial !== undefined) {
      serie.numeroInicial = dto.numeroInicial;
    }
    if (dto.autoAsignar !== undefined) serie.autoAsignar = dto.autoAsignar;
    if (dto.permitirManual !== undefined) {
      serie.permitirManual = dto.permitirManual;
    }
    if (dto.activo !== undefined) serie.activo = dto.activo;

    const saved = await serieRepo.save(serie);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.nombre} (${saved.formato})`,
      detalle: {
        activo: saved.activo,
        autoAsignar: saved.autoAsignar,
        permitirManual: saved.permitirManual,
      },
    });

    const list = await this.listCorrelativosSeries();
    const hydrated = list.find((s) => s.id === saved.id);
    if (hydrated) return hydrated;

    const now = new Date();
    const periodoActual = this.resolvePeriodo(saved.reinicio, now);
    return this.toCorrelativoSerieWithCounter(saved, {
      periodoActual,
      ultimoNumero: 0,
      proximoNumero: saved.numeroInicial,
      proximoCodigo: this.formatCorrelativo(saved.formato, {
        prefijo: saved.prefijo,
        anio: now.getFullYear(),
        mes: now.getMonth() + 1,
        seq: saved.numeroInicial,
      }),
    });
  }

  async ajustarContadorCorrelativo(
    id: string,
    dto: AjustarContadorCorrelativoDto,
    actor = 'admin',
  ): Promise<CorrelativoSerieWithCounter> {
    const { serieRepo, contadorRepo } = this.getCorrelativoRepos();
    const serie = await serieRepo.findOne({ where: { id } });
    if (!serie) {
      throw new NotFoundException(
        `No se encontró la serie correlativa con ID "${id}".`,
      );
    }

    const now = new Date();
    const periodo =
      serie.reinicio === CorrelativoReinicio.CONTINUO
        ? 0
        : (dto.periodo ?? now.getFullYear());

    await contadorRepo.query(
      `INSERT INTO cat_correlativos_contadores (serie_id, periodo, ultimo_numero, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (serie_id, periodo)
       DO UPDATE SET ultimo_numero = $3, updated_at = NOW()`,
      [serie.id, periodo, dto.ultimoNumero],
    );

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_AJUSTADO',
      recursoTipo: 'CATALOGO',
      recursoId: serie.id,
      recursoNombre: serie.nombre,
      detalle: { periodo, ultimoNumero: dto.ultimoNumero },
    });

    const list = await this.listCorrelativosSeries();
    const hydrated = list.find((s) => s.id === serie.id);
    if (!hydrated) {
      throw new NotFoundException('No se pudo recargar la serie correlativa.');
    }
    return hydrated;
  }

  async deleteCorrelativoSerie(id: string, actor = 'admin'): Promise<void> {
    const { serieRepo } = this.getCorrelativoRepos();
    const serie = await serieRepo.findOne({ where: { id } });
    if (!serie) {
      throw new NotFoundException(
        `No se encontró la serie correlativa con ID "${id}".`,
      );
    }
    await serieRepo.remove(serie);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'CATALOGO_CORRELATIVO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: id,
      recursoNombre: serie.nombre,
    });
  }

  async previewCorrelativo(
    query: PreviewCorrelativoQueryDto,
  ): Promise<CorrelativoPreviewResponse> {
    if (!this.correlativoSerieRepo || !this.correlativoContadorRepo) {
      return {
        hasSerie: false,
        serieId: null,
        serieNombre: null,
        formato: null,
        proximoCodigo: null,
        autoAsignar: false,
        permitirManual: true,
      };
    }

    const entidad = query.entidad ?? CorrelativoEntidad.DOCUMENTO;
    const { serie, areaSigla } = await this.resolveMatchingSerie({
      entidad,
      tipoDocumental: query.tipoDocumental,
      area: query.area,
    });

    if (!serie) {
      return {
        hasSerie: false,
        serieId: null,
        serieNombre: null,
        formato: null,
        proximoCodigo: null,
        autoAsignar: false,
        permitirManual: true,
      };
    }

    const now = new Date();
    const periodo = this.resolvePeriodo(serie.reinicio, now);
    const contador = await this.correlativoContadorRepo.findOne({
      where: { serieId: serie.id, periodo },
    });
    const nextSeq = contador ? contador.ultimoNumero + 1 : serie.numeroInicial;

    const proximoCodigo = this.formatCorrelativo(serie.formato, {
      prefijo: serie.prefijo,
      sigla: areaSigla,
      anio: now.getFullYear(),
      mes: now.getMonth() + 1,
      seq: nextSeq,
    });

    return {
      hasSerie: true,
      serieId: serie.id,
      serieNombre: serie.nombre,
      formato: serie.formato,
      proximoCodigo,
      autoAsignar: serie.autoAsignar,
      permitirManual: serie.permitirManual,
    };
  }

  async resolverCodigoParaCreacion(params: {
    entidad: CorrelativoEntidad;
    codigoManual?: string | null;
    tipoDocumental?: string | null;
    area?: string | null;
  }): Promise<{ codigo: string | null; emitido: CorrelativoEmitResult | null }> {
    const manual = params.codigoManual?.trim() || null;

    if (!this.correlativoSerieRepo || !this.correlativoContadorRepo) {
      return { codigo: manual, emitido: null };
    }

    const { serie, areaSigla } = await this.resolveMatchingSerie({
      entidad: params.entidad,
      tipoDocumental: params.tipoDocumental,
      area: params.area,
    });

    if (!serie) {
      return { codigo: manual, emitido: null };
    }

    if (manual) {
      if (!serie.permitirManual) {
        throw new BadRequestException(
          `La serie correlativa "${serie.nombre}" exige asignación automática y no permite ingresar códigos manuales.`,
        );
      }
      return { codigo: manual, emitido: null };
    }

    if (!serie.autoAsignar) {
      return { codigo: null, emitido: null };
    }

    const now = new Date();
    const periodo = this.resolvePeriodo(serie.reinicio, now);

    const rows = (await this.correlativoContadorRepo.query(
      `INSERT INTO cat_correlativos_contadores (serie_id, periodo, ultimo_numero, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (serie_id, periodo)
       DO UPDATE SET ultimo_numero = cat_correlativos_contadores.ultimo_numero + 1, updated_at = NOW()
       RETURNING ultimo_numero`,
      [serie.id, periodo, serie.numeroInicial],
    )) as Array<{ ultimo_numero: number | string }>;

    const numero = Number(rows[0]?.ultimo_numero ?? serie.numeroInicial);
    const codigo = this.formatCorrelativo(serie.formato, {
      prefijo: serie.prefijo,
      sigla: areaSigla,
      anio: now.getFullYear(),
      mes: now.getMonth() + 1,
      seq: numero,
    });

    return {
      codigo,
      emitido: {
        serieId: serie.id,
        serieNombre: serie.nombre,
        codigo,
        numero,
        periodo,
      },
    };
  }
}
