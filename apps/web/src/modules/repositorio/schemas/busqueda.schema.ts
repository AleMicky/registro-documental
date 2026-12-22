import { z } from "zod";

export const busquedaAftsSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1, "Ingresa una consulta AFTS o término de búsqueda.")
    .max(1000, "Máximo 1000 caracteres."),
  nodeType: z.string().trim().max(120).optional(),
  aspect: z.string().trim().max(120).optional(),
  siteId: z.string().trim().max(120).optional(),
});

export type BusquedaAftsFormValues = z.infer<typeof busquedaAftsSchema>;

export const createSharedLinkSchema = z.object({
  nodeId: z.string().trim().min(1, "Ingresa el ID del nodo documento."),
  expiresAt: z.string().trim().optional(),
});

export type CreateSharedLinkFormValues = z.infer<typeof createSharedLinkSchema>;
