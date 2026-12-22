import { Injectable, Optional } from '@nestjs/common';
import {
  AlfrescoCollaborationService,
  type AlfrescoTag,
  type AlfrescoTagList,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { ListTagsQueryDto, TagPayloadDto } from '../dto/tags.dto';

@Injectable()
export class TagsService {
  constructor(
    private readonly collaboration: AlfrescoCollaborationService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  listTags(query: ListTagsQueryDto = {}): Promise<AlfrescoTagList> {
    return this.collaboration.listTags(
      query.skipCount ?? 0,
      query.maxItems ?? 100,
    );
  }

  async updateTag(
    tagId: string,
    dto: TagPayloadDto,
    actor = 'admin',
  ): Promise<AlfrescoTag> {
    const updated = await this.collaboration.updateTag(tagId, dto.tag);
    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: 'TAG_RENOMBRADO',
      recursoTipo: 'TAG',
      recursoId: updated.id,
      recursoNombre: updated.tag,
    });
    return updated;
  }

  listNodeTags(nodeId: string): Promise<AlfrescoTagList> {
    return this.collaboration.listNodeTags(nodeId);
  }

  addNodeTag(nodeId: string, dto: TagPayloadDto): Promise<AlfrescoTag> {
    return this.collaboration.addNodeTag(nodeId, dto.tag);
  }

  removeNodeTag(nodeId: string, tagId: string): Promise<void> {
    return this.collaboration.removeNodeTag(nodeId, tagId);
  }
}
