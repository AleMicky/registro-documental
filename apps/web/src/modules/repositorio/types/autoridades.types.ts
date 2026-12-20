export interface RepositorioGroupAuthority {
  id: string;
  displayName: string;
  isRoot?: boolean;
}

export interface RepositorioUserAuthority {
  id: string;
  firstName: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  enabled?: boolean;
}

export interface RepositorioAutoridadesResponse {
  groups: RepositorioGroupAuthority[];
  users: RepositorioUserAuthority[];
}
