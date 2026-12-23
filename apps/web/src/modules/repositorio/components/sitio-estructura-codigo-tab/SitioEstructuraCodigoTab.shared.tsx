import { z } from "zod";
import type { SitioConfigDetalle } from "@/modules/repositorio/types/sitio-config.types";

export const createSitioEsquemaSchema = z.object({
  codigo: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(60, "Máximo 60 caracteres"),
  nombre: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(120, "Máximo 120 caracteres"),
  prefijoInicial: z.string().trim().max(40, "Máximo 40 caracteres"),
});

export type CreateSitioEsquemaValues = z.infer<typeof createSitioEsquemaSchema>;

export interface SitioEstructuraCodigoTabProps {
  siteId: string;
  siteTitle: string;
  detalle: SitioConfigDetalle;
}
