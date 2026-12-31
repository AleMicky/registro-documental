import { api } from "@/lib/api";
import type {
  EstadoIa,
  SugerenciasMetadatos,
  SugerirMetadatosPayload,
} from "../types/sugerencias-ia.types";

export async function getEstadoIa(): Promise<EstadoIa> {
  const { data } = await api.get<EstadoIa>("/ia/estado");
  return data;
}

export async function sugerirMetadatos({
  file,
  parentFolderId,
  expedienteId,
  signal,
}: SugerirMetadatosPayload): Promise<SugerenciasMetadatos> {
  const formData = new FormData();
  formData.append("file", file);
  if (expedienteId) formData.append("expedienteId", expedienteId);
  else if (parentFolderId) formData.append("parentFolderId", parentFolderId);

  const { data } = await api.post<SugerenciasMetadatos>(
    "/ia/sugerencias-metadatos",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      // Un escaneado pasa por OCR y luego por el modelo: puede tardar minutos.
      timeout: 5 * 60_000,
      signal,
    },
  );
  return data;
}
