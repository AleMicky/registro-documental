import { api } from "@/lib/api";
import type { PermisosEfectivos } from "../types/permisos-granulares.types";

export async function getMisPermisos(): Promise<PermisosEfectivos> {
  const { data } = await api.get<PermisosEfectivos>(
    "/seguridad/permisos/mis-permisos",
  );
  return data;
}

export async function inicializarRolesPermisosKeycloak(): Promise<{
  creados: string[];
  existentes: string[];
}> {
  const { data } = await api.post<{ creados: string[]; existentes: string[] }>(
    "/seguridad/permisos/inicializar-roles-keycloak",
  );
  return data;
}
