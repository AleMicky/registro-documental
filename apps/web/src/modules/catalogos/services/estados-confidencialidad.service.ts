import { api } from "@/lib/api";

export interface CatEstadoDocumentalItem {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  orden: number;
  esInicial: boolean;
  esVigente: boolean;
  bloqueaEdicion: boolean;
  esRetirado: boolean;
  colorVariant: string;
  activo: boolean;
}

export interface CatNivelConfidencialidadItem {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  orden: number;
  requiereAutorizacionEspecial: boolean;
  colorVariant: string;
  activo: boolean;
}

export async function listEstadosDocumentales(
  soloActivos = true,
): Promise<CatEstadoDocumentalItem[]> {
  const { data } = await api.get<CatEstadoDocumentalItem[]>(
    "/catalogos/estados-documentales",
    { params: soloActivos ? { soloActivos: true } : undefined },
  );
  return data;
}

export async function listNivelesConfidencialidad(
  soloActivos = true,
): Promise<CatNivelConfidencialidadItem[]> {
  const { data } = await api.get<CatNivelConfidencialidadItem[]>(
    "/catalogos/niveles-confidencialidad",
    { params: soloActivos ? { soloActivos: true } : undefined },
  );
  return data;
}
