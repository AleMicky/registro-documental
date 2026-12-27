import { toast } from "@/lib/toast";
import type { Documento } from "../types/documento.types";

/** Avisa cuando el documento se guardó pero Alfresco rechazó sus metadatos. */
export function avisarSyncPendiente(documento?: Partial<Documento> | null) {
  if (!documento?.alfrescoSyncPendiente) return;
  toast.warning(
    "Alfresco no recibió los metadatos",
    `"${documento.titulo}" se guardó, pero puede reintentar la sincronización desde el documento.`,
  );
}
