import type { SeguridadGrupo } from "../types/seguridad.types";

export interface FlatGrupoItem {
  id: string;
  name: string;
  path: string;
  depth: number;
  grupo: SeguridadGrupo;
}

export function flattenGrupos(
  grupos: SeguridadGrupo[],
  depth = 0,
): FlatGrupoItem[] {
  const result: FlatGrupoItem[] = [];
  for (const grupo of grupos) {
    result.push({
      id: grupo.id,
      name: grupo.name,
      path: grupo.path,
      depth,
      grupo,
    });
    if (grupo.subGroups.length > 0) {
      result.push(...flattenGrupos(grupo.subGroups, depth + 1));
    }
  }
  return result;
}
