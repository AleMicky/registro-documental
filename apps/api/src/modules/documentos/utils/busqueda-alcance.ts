import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import type { DocumentosAccessService } from '../services/documentos-access.service';

/** Sitios y niveles que delimitan lo que el usuario puede encontrar. */
export async function resolverAlcance(
  deps: {
    alfrescoService: AlfrescoService;
    accessService: DocumentosAccessService;
  },
  user: AuthenticatedUser,
) {
  const isAdmin = deps.alfrescoService.isAppAdmin(user);
  const restringidos = deps.accessService.canReadReservada(user)
    ? []
    : await deps.accessService.getNivelesRestringidos();
  let sitiosFallo = false;
  const userSites = isAdmin
    ? []
    : await deps.alfrescoService.listUserSites(user.username).catch(() => {
        sitiosFallo = true;
        return [];
      });

  return { isAdmin, restringidos, userSites, sitiosFallo, user };
}
