import { api } from "@/lib/api";
import type { AuditoriaLogItem } from "@/modules/auditoria";
import type {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from "@/modules/documentos";

export interface DashboardCountItem {
  key: string;
  count: number;
}

export interface DashboardResumenResponse {
  totals: {
    expedientes: number;
    documentos: number;
    documentosActivos: number;
    tamanoTotalBytes: number;
  };
  expedientesPorEstado: DashboardCountItem[];
  documentosPorConfidencialidad: DashboardCountItem[];
  documentosPorArea: DashboardCountItem[];
  recentDocumentos: Array<{
    id: string;
    codigo: string | null;
    titulo: string;
    nombreArchivo: string;
    area: string | null;
    confidencialidad: DocumentoConfidencialidad | null;
    estado: DocumentoEstado;
    versionLabel: string;
    creadoPor: string;
    createdAt: string;
  }>;
  recentAuditoria: AuditoriaLogItem[];
}

export async function getDashboardResumen(): Promise<DashboardResumenResponse> {
  const { data } = await api.get<DashboardResumenResponse>("/dashboard/resumen");
  return data;
}
