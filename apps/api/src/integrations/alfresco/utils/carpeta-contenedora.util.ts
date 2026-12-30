import type { AlfrescoService } from '../alfresco.service';

/**
 * Carpeta que contiene un nodo. Se consulta antes de moverlo o eliminarlo para
 * auditar el cambio; si falla, no debe impedir la operación.
 */
export async function carpetaContenedora(
  alfresco: Pick<AlfrescoService, 'getNode'>,
  nodeId: string,
): Promise<string | undefined> {
  try {
    return (await alfresco.getNode(nodeId)).parentId;
  } catch {
    return undefined;
  }
}
