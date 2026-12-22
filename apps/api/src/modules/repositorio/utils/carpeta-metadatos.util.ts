import type { AlfrescoNode } from '../../../integrations/alfresco';
import type { CarpetaMetadatosConfig } from '../entities/carpeta-metadatos-config.entity';
import type {
  CarpetaAlfrescoMetadatos,
  CarpetaMetadatosConfigItem,
} from '../types/carpeta-metadatos.types';

export function cleanNullableText(value?: string | null): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function cleanStringList(values?: string[]): string[] {
  if (!Array.isArray(values)) return [];
  const unique = new Set<string>();
  for (const item of values) {
    const trimmed = String(item ?? '').trim();
    if (trimmed) unique.add(trimmed);
  }
  return Array.from(unique);
}

export function sanitizeAlfrescoProperties(
  properties?: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  if (!properties) return sanitized;
  for (const [key, value] of Object.entries(properties)) {
    const cleanKey = key.trim();
    if (!cleanKey || cleanKey === 'cm:title' || cleanKey === 'cm:description') {
      continue;
    }
    sanitized[cleanKey] = typeof value === 'string' ? value.trim() : value;
  }
  return sanitized;
}

export function toAlfrescoMetadatos(
  node: AlfrescoNode,
  aspectoExpediente: string,
): CarpetaAlfrescoMetadatos {
  const props = node.properties ?? {};
  const fullPath = node.path?.name
    ? `${node.path.name}/${node.name}`
    : node.name;
  return {
    nodeId: node.id,
    name: node.name,
    nodeType: node.nodeType,
    path: fullPath,
    title: typeof props['cm:title'] === 'string' ? props['cm:title'] : null,
    description:
      typeof props['cm:description'] === 'string'
        ? props['cm:description']
        : null,
    aspectNames: node.aspectNames ?? [],
    properties: props,
    aspectoExpediente,
    modifiedAt: node.modifiedAt ?? null,
  };
}

export function toCarpetaConfigItem(
  entity: CarpetaMetadatosConfig,
  inheritedFromNodeId: string | null,
  inheritedFromName: string | null,
): CarpetaMetadatosConfigItem {
  return {
    id: entity.id,
    alfrescoNodeId: entity.alfrescoNodeId,
    alfrescoPath: entity.alfrescoPath,
    nombreCarpeta: entity.nombreCarpeta,
    heredarASubcarpetas: entity.heredarASubcarpetas,
    defaultTipoDocumental: entity.defaultTipoDocumental,
    defaultEspecialidadCodigo: entity.defaultEspecialidadCodigo,
    defaultEtapaCodigo: entity.defaultEtapaCodigo,
    defaultConfidencialidad: entity.defaultConfidencialidad,
    defaultEstado: entity.defaultEstado,
    defaultResponsable: entity.defaultResponsable,
    defaultPalabrasClave: entity.defaultPalabrasClave ?? [],
    camposObligatorios: entity.camposObligatorios ?? [],
    camposVisibles: entity.camposVisibles ?? [],
    valoresPorDefecto: entity.valoresPorDefecto ?? {},
    esquemaCodificacionId: entity.esquemaCodificacionId ?? null,
    creadoPor: entity.creadoPor,
    actualizadoPor: entity.actualizadoPor,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
    inheritedFromNodeId,
    inheritedFromName,
  };
}
