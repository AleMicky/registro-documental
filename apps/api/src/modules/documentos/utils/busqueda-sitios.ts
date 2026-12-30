import type { AlfrescoService } from '../../../integrations/alfresco';
import type { resolverAlcance } from './busqueda-alcance';

/** Sitios donde el usuario puede buscar; el administrador, en todos. */
export async function listarSitiosVisibles(
  alfrescoService: AlfrescoService,
  { isAdmin, userSites }: Awaited<ReturnType<typeof resolverAlcance>>,
) {
  if (!isAdmin) return userSites;
  const { items } = await alfrescoService
    .listSites({ skipCount: 0, maxItems: 100, includeDocumentLibrary: true })
    .catch(() => ({ items: [] }));
  return items;
}
