import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../modules/auth';

export type NodeAccessAction =
  | 'preview'
  | 'download'
  | 'history'
  | 'edit'
  | 'delete';

export interface NodeAccessPolicy {
  assert(
    nodeId: string,
    user: AuthenticatedUser,
    action: NodeAccessAction,
  ): Promise<void>;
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
    if (!this.policy) {
      throw new ServiceUnavailableException(
        'La política de acceso a documentos no está disponible.',
      );
    }
    await this.policy.assert(nodeId, user, action);
  }
}
