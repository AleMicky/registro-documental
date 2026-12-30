import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  ApplyPlantillaDto,
  CreatePlantillaDto,
  UpdatePlantillaDto,
} from '../dto/plantillas.dto';
import {
  CatPlantillaCarpeta,
  type PlantillaCarpetaNodo,
} from '../entities/cat-plantilla-carpeta.entity';
import type { ApplyPlantillaResult } from '../types/plantillas.types';

@Injectable()
export class PlantillasService {
  private readonly logger = new Logger(PlantillasService.name);

  constructor(
    @InjectRepository(CatPlantillaCarpeta)
    private readonly plantillaRepo: Repository<CatPlantillaCarpeta>,
    private readonly alfrescoService: AlfrescoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  async listPlantillas(soloActivos = false): Promise<CatPlantillaCarpeta[]> {
    return this.plantillaRepo.find({
      where: soloActivos ? { activo: true } : undefined,
      order: { nombre: 'ASC' },
    });
  }

  async createPlantilla(
    dto: CreatePlantillaDto,
    actor: string,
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
    actor: string,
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

  async deletePlantilla(id: string, actor: string): Promise<void> {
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
    actor: string,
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

    const nodosModificados = new Set<string>();
    await this.applyNodesRecursive(
      dto.targetFolderId.trim(),
      plantilla.estructura ?? [],
      result,
      nodosModificados,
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
      nodosModificados: [...nodosModificados],
    });

    return result;
  }

  private async applyNodesRecursive(
    parentId: string,
    nodes: PlantillaCarpetaNodo[],
    result: ApplyPlantillaResult,
    nodosModificados: Set<string>,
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
          nodosModificados.add(created.id).add(parentId);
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
        await this.applyNodesRecursive(
          folderId,
          nodeDef.children,
          result,
          nodosModificados,
        );
      }
    }
  }
}
