import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../modules/auth';
import type { AlfrescoNode } from './types/alfresco.types';

export type NodoConAutor = Pick<
  AlfrescoNode,
  'id' | 'modifiedAt' | 'modifiedByUser'
>;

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

  /** Rechaza un archivo cuyo formato no está permitido. */
  assertFileAllowed(fileName: string): Promise<void>;

  /** Rechaza un cambio de nombre hacia un formato no permitido. */
  assertRenameAllowed(current: string, next: string): Promise<void>;

  /** Sustituye la cuenta técnica por la persona que hizo el último cambio. */
  withRealAuthor<T extends NodoConAutor>(nodes: T[]): Promise<T[]>;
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

  async assertFileAllowed(...fileNames: (string | undefined)[]): Promise<void> {
    for (const name of fileNames) {
      if (name?.trim()) await this.getPolicy().assertFileAllowed(name);
    }
  }

  assertRenameAllowed(current: string, next: string): Promise<void> {
    return this.getPolicy().assertRenameAllowed(current, next);
  }

  withRealAuthor<T extends NodoConAutor>(nodes: T[]): Promise<T[]> {
    return this.getPolicy().withRealAuthor(nodes);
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
