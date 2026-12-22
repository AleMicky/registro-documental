import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import {
  AlfrescoService,
  type AlfrescoNode,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type {
  UpdateCarpetaAlfrescoMetadatosDto,
  UpsertCarpetaMetadatosConfigDto,
} from '../dto/carpeta-metadatos.dto';
import { CarpetaMetadatosConfig } from '../entities/carpeta-metadatos-config.entity';
import type {
  CarpetaAlfrescoMetadatos,
  CarpetaMetadatosConfigItem,
  CarpetaMetadatosDetalle,
} from '../types/carpeta-metadatos.types';
import {
  cleanNullableText,
  cleanStringList,
  sanitizeAlfrescoProperties,
  toAlfrescoMetadatos,
  toCarpetaConfigItem,
} from '../utils/carpeta-metadatos.util';

@Injectable()
export class CarpetaMetadatosService {
  constructor(
    @InjectRepository(CarpetaMetadatosConfig)
    private readonly configRepo: Repository<CarpetaMetadatosConfig>,
    private readonly alfrescoService: AlfrescoService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional()
    private readonly camposDocumentoService?: CamposDocumentoService,
  ) {}

  async getDetalle(nodeId: string): Promise<CarpetaMetadatosDetalle> {
    const node = await this.alfrescoService.getNode(nodeId);
    if (!node.isFolder) {
      throw new BadRequestException(
        'El nodo seleccionado no corresponde a una carpeta en Alfresco.',
      );
    }

    const aspectoExpediente = await this.getAspectoExpediente();
    const direct = await this.configRepo.findOne({
      where: { alfrescoNodeId: node.id },
    });

    const directItem = direct ? toCarpetaConfigItem(direct, null, null) : null;
    const effectiveConfig =
      directItem ?? (await this.resolveInheritedConfig(node));

    return {
      alfresco: toAlfrescoMetadatos(node, aspectoExpediente),
      config: directItem,
      effectiveConfig,
    };
  }

  async getEffectiveConfig(
    nodeId: string,
  ): Promise<CarpetaMetadatosConfigItem | null> {
    const direct = await this.configRepo.findOne({
      where: { alfrescoNodeId: nodeId },
    });
    if (direct) return toCarpetaConfigItem(direct, null, null);

    try {
      const node = await this.alfrescoService.getNode(nodeId);
      if (node.id !== nodeId) {
        const byResolvedId = await this.configRepo.findOne({
          where: { alfrescoNodeId: node.id },
        });
        if (byResolvedId) return toCarpetaConfigItem(byResolvedId, null, null);
      }
      return this.resolveInheritedConfig(node);
    } catch {
      return null;
    }
  }

  async updateAlfrescoMetadatos(
    nodeId: string,
    dto: UpdateCarpetaAlfrescoMetadatosDto,
    user: AuditActor,
  ): Promise<CarpetaAlfrescoMetadatos> {
    const current = await this.alfrescoService.getNode(nodeId);
    if (!current.isFolder) {
      throw new BadRequestException(
        'Solo se pueden editar metadatos de carpeta sobre nodos de tipo carpeta.',
      );
    }

    const aspectNames = dto.aspectNames
      ? Array.from(
          new Set([
            ...(current.aspectNames ?? []),
            ...dto.aspectNames.map((a) => a.trim()).filter(Boolean),
          ]),
        )
      : undefined;

    const sanitizedProps = sanitizeAlfrescoProperties(dto.properties);

    const updated = await this.alfrescoService.updateNode(current.id, {
      title: dto.title !== undefined ? dto.title.trim() : undefined,
      description:
        dto.description !== undefined ? dto.description.trim() : undefined,
      aspectNames,
      properties:
        Object.keys(sanitizedProps).length > 0 ? sanitizedProps : undefined,
    });

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CARPETA_METADATOS_ALFRESCO_ACTUALIZADOS',
      recursoTipo: 'REPOSITORIO',
      recursoId: updated.id,
      recursoNombre: updated.path?.name
        ? `${updated.path.name}/${updated.name}`
        : updated.name,
      detalle: {
        updatedProperties: Object.keys(sanitizedProps),
        aspectNames: dto.aspectNames ?? null,
      },
    });

    return toAlfrescoMetadatos(updated, await this.getAspectoExpediente());
  }

  async upsertConfig(
    nodeId: string,
    dto: UpsertCarpetaMetadatosConfigDto,
    user: AuditActor,
  ): Promise<CarpetaMetadatosConfigItem> {
    const node = await this.alfrescoService.getNode(nodeId);
    if (!node.isFolder) {
      throw new BadRequestException(
        'Solo se puede configurar metadata por defecto sobre carpetas.',
      );
    }

    const fullPath = node.path?.name
      ? `${node.path.name}/${node.name}`
      : node.name;
    const existing = await this.configRepo.findOne({
      where: { alfrescoNodeId: node.id },
    });

    const camposObligatorios =
      dto.camposObligatorios !== undefined
        ? await this.filterValidFieldKeys(dto.camposObligatorios)
        : (existing?.camposObligatorios ?? []);

    const camposVisibles =
      dto.camposVisibles !== undefined
        ? await this.filterValidFieldKeys(dto.camposVisibles)
        : (existing?.camposVisibles ?? []);

    const valoresPorDefecto =
      dto.valoresPorDefecto !== undefined
        ? dto.valoresPorDefecto
        : (existing?.valoresPorDefecto ?? {});

    const readStrDefault = (key: string): string | null | undefined => {
      const val = valoresPorDefecto[key];
      if (typeof val === 'string') return cleanNullableText(val);
      return undefined;
    };

    const payload = {
      alfrescoNodeId: node.id,
      alfrescoPath: fullPath,
      nombreCarpeta: node.name,
      heredarASubcarpetas:
        dto.heredarASubcarpetas ?? existing?.heredarASubcarpetas ?? true,
      defaultTipoDocumental:
        dto.defaultTipoDocumental !== undefined
          ? cleanNullableText(dto.defaultTipoDocumental)
          : (readStrDefault('tipoDocumental') ??
            existing?.defaultTipoDocumental ??
            null),
      defaultEspecialidadCodigo:
        dto.defaultEspecialidadCodigo !== undefined
          ? cleanNullableText(dto.defaultEspecialidadCodigo)
          : (readStrDefault('especialidadCodigo') ??
            existing?.defaultEspecialidadCodigo ??
            null),
      defaultEtapaCodigo:
        dto.defaultEtapaCodigo !== undefined
          ? cleanNullableText(dto.defaultEtapaCodigo)
          : (readStrDefault('etapaCodigo') ??
            existing?.defaultEtapaCodigo ??
            null),
      defaultConfidencialidad:
        dto.defaultConfidencialidad !== undefined
          ? cleanNullableText(dto.defaultConfidencialidad)
          : (readStrDefault('confidencialidad') ??
            existing?.defaultConfidencialidad ??
            null),
      defaultEstado:
        dto.defaultEstado !== undefined
          ? cleanNullableText(dto.defaultEstado)
          : (readStrDefault('estado') ?? existing?.defaultEstado ?? null),
      defaultResponsable:
        dto.defaultResponsable !== undefined
          ? cleanNullableText(dto.defaultResponsable)
          : (readStrDefault('responsable') ??
            existing?.defaultResponsable ??
            null),
      defaultPalabrasClave:
        dto.defaultPalabrasClave !== undefined
          ? cleanStringList(dto.defaultPalabrasClave)
          : (existing?.defaultPalabrasClave ?? []),
      camposObligatorios,
      camposVisibles,
      valoresPorDefecto,
      esquemaCodificacionId:
        dto.esquemaCodificacionId !== undefined
          ? cleanNullableText(dto.esquemaCodificacionId)
          : (existing?.esquemaCodificacionId ?? null),
    };

    const saved = existing
      ? await this.configRepo.save(
          Object.assign(existing, payload, buildUpdateAudit(user)),
        )
      : await this.configRepo.save(
          this.configRepo.create({ ...payload, ...buildCreateAudit(user) }),
        );

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CARPETA_METADATOS_CONFIG_ACTUALIZADA',
      recursoTipo: 'REPOSITORIO',
      recursoId: node.id,
      recursoNombre: fullPath,
      detalle: {
        heredarASubcarpetas: saved.heredarASubcarpetas,
        camposObligatorios: saved.camposObligatorios,
      },
    });

    return toCarpetaConfigItem(saved, null, null);
  }

  async deleteConfig(nodeId: string, user: AuditActor): Promise<void> {
    const existing = await this.configRepo.findOne({
      where: { alfrescoNodeId: nodeId },
    });
    if (!existing) return;

    await this.configRepo.delete({ id: existing.id });
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CARPETA_METADATOS_CONFIG_ELIMINADA',
      recursoTipo: 'REPOSITORIO',
      recursoId: existing.alfrescoNodeId,
      recursoNombre: existing.alfrescoPath ?? existing.nombreCarpeta ?? nodeId,
    });
  }

  private async filterValidFieldKeys(keys: string[]): Promise<string[]> {
    const cleaned = cleanStringList(keys);
    if (!this.camposDocumentoService || cleaned.length === 0) return cleaned;
    const active = await this.camposDocumentoService.list(true, 'DOCUMENTO');
    if (active.length === 0) return cleaned;
    const allowed = new Set(active.map((c) => c.clave));
    return cleaned.filter((k) => allowed.has(k));
  }

  private async getAspectoExpediente(): Promise<string> {
    return (
      (await this.parametrosService
        ?.getValor('ALFRESCO_ASPECT_PROYECTO', 'ende:fichaExpediente')
        .catch(() => 'ende:fichaExpediente')) ?? 'ende:fichaExpediente'
    );
  }

  private async resolveInheritedConfig(
    node: AlfrescoNode,
  ): Promise<CarpetaMetadatosConfigItem | null> {
    const ancestorElements = [...(node.path?.elements ?? [])].reverse();
    const ancestorIds = ancestorElements.map((e) => e.id).filter(Boolean);
    if (ancestorIds.length === 0) return null;

    const configs = await this.configRepo.find({
      where: {
        alfrescoNodeId: In(ancestorIds),
        heredarASubcarpetas: true,
      },
    });
    if (configs.length === 0) return null;

    const byNodeId = new Map(configs.map((c) => [c.alfrescoNodeId, c]));
    for (const ancestor of ancestorElements) {
      const found = byNodeId.get(ancestor.id);
      if (found) {
        return toCarpetaConfigItem(
          found,
          ancestor.id,
          ancestor.name || found.nombreCarpeta,
        );
      }
    }
    return null;
  }
}
