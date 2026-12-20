import { api } from "@/lib/api";
import type {
  AlfrescoUsuariosPreviewResponse,
  ImportAlfrescoUsersPayload,
  ImportAlfrescoUsersResult,
  ReconciliacionEjecutarResult,
  ReconciliacionPreviewResponse,
} from "../types/alfresco-sync.types";

export async function listAlfrescoUsuariosParaImportar(): Promise<AlfrescoUsuariosPreviewResponse> {
  const { data } = await api.get<AlfrescoUsuariosPreviewResponse>(
    "/seguridad/alfresco/usuarios",
  );
  return data;
}

export async function importarUsuariosAlfresco(
  payload: ImportAlfrescoUsersPayload,
): Promise<ImportAlfrescoUsersResult> {
  const { data } = await api.post<ImportAlfrescoUsersResult>(
    "/seguridad/alfresco/importar-usuarios",
    payload,
  );
  return data;
}

export async function getReconciliacionPreview(): Promise<ReconciliacionPreviewResponse> {
  const { data } = await api.get<ReconciliacionPreviewResponse>(
    "/seguridad/reconciliacion",
  );
  return data;
}

export async function ejecutarReconciliacion(): Promise<ReconciliacionEjecutarResult> {
  const { data } = await api.post<ReconciliacionEjecutarResult>(
    "/seguridad/reconciliacion/ejecutar",
  );
  return data;
}
