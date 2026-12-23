import type {
  CreateSitioPayload,
  RepositorioSitio,
  UpdateSitioPayload,
} from "@/modules/repositorio/types/sitios.types";

export interface SitioFormDialogProps {
  open: boolean;
  sitio: RepositorioSitio | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onCreate: (payload: CreateSitioPayload) => void;
  onUpdate: (siteId: string, payload: UpdateSitioPayload) => void;
}

export function slugify(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
