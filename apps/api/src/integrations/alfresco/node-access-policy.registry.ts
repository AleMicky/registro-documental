import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../modules/auth';

/** `thumbnail` aplica las reglas de acceso sin auditarse como visualización. */
export type NodeAccessAction =
  'preview' | 'thumbnail' | 'download' | 'history' | 'edit' | 'delete';

export interface NodeAccessPolicy {
  assert(
    nodeId: string,
    user: AuthenticatedUser,
    action: NodeAccessAction,
  ): Promise<void>;

  getHidden(nodeIds: string[], user: AuthenticatedUser): Promise<Set<string>>;

  /** Si la clasificación del nodo admite una miniatura legible. */
  allowsLargeThumbnail(nodeId: string): Promise<boolean>;
}

/**
 * Permite que los módulos de negocio añadan reglas sobre los nodos expuestos en
 * `/alfresco`, sin que la integración dependa de ellos.
 */
@Injectable()
export class NodeAccessPolicyRegistry {
  private policy?: NodeAccessPolicy;

  register(policy: NodeAccessPolicy): void {
    this.policy = policy;
  }

  async assert(
    nodeId: string,
    user: AuthenticatedUser,
    action: NodeAccessAction,
  ): Promise<void> {
    await this.getPolicy().assert(nodeId, user, action);
  }

  allowsLargeThumbnail(nodeId: string): Promise<boolean> {
    return this.getPolicy().allowsLargeThumbnail(nodeId);
  }

  async filterVisible<T extends { id: string }>(
    nodes: T[],
    user: AuthenticatedUser,
  ): Promise<T[]> {
    const hidden = await this.getPolicy().getHidden(
      nodes.map((node) => node.id),
      user,
    );
    return nodes.filter((node) => !hidden.has(node.id));
  }

  private getPolicy(): NodeAccessPolicy {
    if (!this.policy) {
      throw new ServiceUnavailableException(
        'La política de acceso a documentos no está disponible.',
      );
    }
    return this.policy;
  }
}
