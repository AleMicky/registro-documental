import { z } from "zod";

export const uploadVersionSchema = z.object({
  comment: z.string().trim().max(500).optional(),
  majorVersion: z.boolean(),
});

export type UploadVersionFormValues = z.infer<typeof uploadVersionSchema>;
