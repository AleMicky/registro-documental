import type { AlfrescoPagination } from "./common.types";

export interface RepoAuditApp {
  id: string;
  name?: string;
  isEnabled: boolean;
  maxEntryId?: number;
  minEntryId?: number;
}

export interface RepoAuditEntry {
  id: string;
  auditApplicationId: string;
  createdByUser?: { id: string; displayName: string };
  createdAt?: string;
  values?: Record<string, unknown>;
}

export interface RepoAuditEntryList {
  items: RepoAuditEntry[];
  pagination: AlfrescoPagination;
}
