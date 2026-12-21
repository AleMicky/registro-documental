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
    status: 'created' | 'existing';
  }>;
}
