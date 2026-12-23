import type {
  AlfrescoNode,
  AlfrescoNodePermissionsDetail,
  UpdateNodePermissionsParams,
} from '../types/alfresco.types';
import { AlfrescoApiBase } from './alfresco-api.base';
import { AlfrescoEntryResponse } from './alfresco-api.types';

export class AlfrescoAclApi extends AlfrescoApiBase {
  async getNodePermissions(
    nodeId: string,
  ): Promise<AlfrescoNodePermissionsDetail> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(`/nodes/${encodeURIComponent(targetId)}`, {
      include: 'path,permissions',
    });

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      { method: 'GET' },
    );

    return this.mapNodePermissionsDetail(data.entry);
  }

  async updateNodePermissions(
    nodeId: string,
    params: UpdateNodePermissionsParams,
  ): Promise<AlfrescoNodePermissionsDetail> {
    const targetId = this.resolveNodeId(nodeId);
    const url = this.buildCoreUrl(`/nodes/${encodeURIComponent(targetId)}`, {
      include: 'path,permissions',
    });

    const permissionsBody: Record<string, unknown> = {};
    if (params.isInheritanceEnabled !== undefined) {
      permissionsBody.isInheritanceEnabled = params.isInheritanceEnabled;
    }
    if (params.locallySet !== undefined) {
      permissionsBody.locallySet = params.locallySet.map((item) => ({
        authorityId: item.authorityId.trim(),
        name: item.name.trim(),
        accessStatus: item.accessStatus,
      }));
    }

    const data = await this.requestJson<AlfrescoEntryResponse<AlfrescoNode>>(
      url,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: permissionsBody }),
      },
    );

    return this.mapNodePermissionsDetail(data.entry);
  }

  mapNodePermissionsDetail(node: AlfrescoNode): AlfrescoNodePermissionsDetail {
    const path = node.path?.name ? `${node.path.name}/${node.name}` : node.name;

    return {
      nodeId: node.id,
      name: node.name,
      nodeType: node.nodeType,
      isFolder: node.isFolder,
      path,
      isInheritanceEnabled: node.permissions?.isInheritanceEnabled !== false,
      inherited: node.permissions?.inherited ?? [],
      locallySet: node.permissions?.locallySet ?? [],
      settable: node.permissions?.settable ?? [
        'Coordinator',
        'Collaborator',
        'Contributor',
        'Editor',
        'Consumer',
      ],
    };
  }
}
