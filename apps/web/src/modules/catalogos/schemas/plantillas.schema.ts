import { z } from "zod";

export const plantillaNodoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre de la subcarpeta es obligatorio.")
    .max(200, "Máximo 200 caracteres."),
  title: z.string().trim().max(255, "Máximo 255 caracteres."),
  breakInheritance: z.boolean(),
});

export const plantillaFormSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la plantilla es obligatorio.")
    .max(120, "Máximo 120 caracteres."),
  descripcion: z.string().trim().max(500, "Máximo 500 caracteres."),
  activo: z.boolean(),
  estructura: z
    .array(plantillaNodoSchema)
    .min(1, "Agrega al menos una subcarpeta a la plantilla."),
});

export type PlantillaFormValues = z.infer<typeof plantillaFormSchema>;

export const applyPlantillaFormSchema = z.object({
  plantillaId: z.string().trim().min(1, "Seleccione una plantilla."),
});

export type ApplyPlantillaFormValues = z.infer<typeof applyPlantillaFormSchema>;
