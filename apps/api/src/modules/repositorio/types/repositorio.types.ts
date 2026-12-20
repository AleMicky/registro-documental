import type {
  AlfrescoGroup,
  AlfrescoPerson,
  AlfrescoSite,
  AlfrescoSiteGroupMember,
  AlfrescoSitePersonMember,
} from '../../../integrations/alfresco';

export interface RepositorioSitioDetalle {
  site: AlfrescoSite;
  groupMembers: AlfrescoSiteGroupMember[];
  personMembers: AlfrescoSitePersonMember[];
}

export interface RepositorioAutoridadesResponse {
  groups: AlfrescoGroup[];
  users: AlfrescoPerson[];
}
