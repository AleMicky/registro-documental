export interface PlantillaCarpetaPermission {
  authorityId: string;
  name: string;
  accessStatus: "ALLOWED" | "DENIED";
}

export interface PlantillaCarpetaNodo {
  name: string;
  title?: string;
  description?: string;
  breakInheritance?: boolean;
  permissions?: PlantillaCarpetaPermission[];
  children?: PlantillaCarpetaNodo[];
}

export interface CatPlantillaCarpeta {
  id: string;
  nombre: string;
  descripcion: string | null;
  estructura: PlantillaCarpetaNodo[];
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlantillaPayload {
  nombre: string;
  descripcion?: string;
  estructura: PlantillaCarpetaNodo[];
  activo?: boolean;
}

export interface UpdatePlantillaPayload {
  nombre?: string;
  descripcion?: string;
  estructura?: PlantillaCarpetaNodo[];
  activo?: boolean;
}

export interface ApplyPlantillaResult {
  plantillaId: string;
  plantillaNombre: string;
  targetFolderId: string;
  createdCount: number;
  skippedExistingCount: number;
  aclAppliedCount: number;
  folders: Array<{
    name: string;
    nodeId: string;
    status: "created" | "existing";
  }>;
}
