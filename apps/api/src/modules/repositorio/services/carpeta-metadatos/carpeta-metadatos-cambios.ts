import { BadRequestException } from '@nestjs/common';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../../common';
import type {
  UpdateCarpetaAlfrescoMetadatosDto,
  UpsertCarpetaMetadatosConfigDto,
} from '../../dto/carpeta-metadatos.dto';
import type {
  CarpetaAlfrescoMetadatos,
  CarpetaMetadatosConfigItem,
} from '../../types/carpeta-metadatos.types';
import {
  cleanNullableText,
  cleanStringList,
  sanitizeAlfrescoProperties,
  toAlfrescoMetadatos,
  toCarpetaConfigItem,
} from '../../utils/carpeta-metadatos.util';
import { CarpetaMetadatosBase } from './carpeta-metadatos.base';

export class CarpetaMetadatosCambios extends CarpetaMetadatosBase {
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
}
