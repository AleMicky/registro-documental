import { Injectable } from '@nestjs/common';
import {
  AlfrescoCollaborationService,
  type AlfrescoComment,
  type AlfrescoCommentList,
} from '../../../integrations/alfresco';
import type {
  ComentarioPayloadDto,
  ListComentariosQueryDto,
} from '../dto/comentarios.dto';

@Injectable()
export class ComentariosService {
  constructor(private readonly collaboration: AlfrescoCollaborationService) {}

  listNodeComments(
    nodeId: string,
    query: ListComentariosQueryDto = {},
  ): Promise<AlfrescoCommentList> {
    return this.collaboration.listNodeComments(
      nodeId,
      query.skipCount ?? 0,
      query.maxItems ?? 50,
    );
  }

  addNodeComment(
    nodeId: string,
    dto: ComentarioPayloadDto,
  ): Promise<AlfrescoComment> {
    return this.collaboration.addNodeComment(nodeId, dto.content);
  }

  updateNodeComment(
    nodeId: string,
    commentId: string,
    dto: ComentarioPayloadDto,
  ): Promise<AlfrescoComment> {
    return this.collaboration.updateNodeComment(nodeId, commentId, dto.content);
  }

  deleteNodeComment(nodeId: string, commentId: string): Promise<void> {
    return this.collaboration.deleteNodeComment(nodeId, commentId);
  }
}
