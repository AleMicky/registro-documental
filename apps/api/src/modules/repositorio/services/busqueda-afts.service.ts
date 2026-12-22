import { Injectable } from '@nestjs/common';
import {
  AlfrescoService,
  type AlfrescoNodeList,
} from '../../../integrations/alfresco';
import type { BusquedaAftsQueryDto } from '../dto/busqueda-afts.dto';

@Injectable()
export class BusquedaAftsService {
  constructor(private readonly alfrescoService: AlfrescoService) {}

  search(dto: BusquedaAftsQueryDto): Promise<AlfrescoNodeList> {
    const clauses: string[] = [`(${dto.query.trim()})`];

    if (dto.nodeType?.trim()) {
      clauses.push(`TYPE:"${dto.nodeType.trim()}"`);
    }
    if (dto.aspect?.trim()) {
      clauses.push(`ASPECT:"${dto.aspect.trim()}"`);
    }
    if (dto.siteId?.trim()) {
      clauses.push(`SITE:"${dto.siteId.trim()}"`);
    }

    return this.alfrescoService.searchNodes({
      query: clauses.join(' AND '),
      skipCount: dto.skipCount ?? 0,
      maxItems: dto.maxItems ?? 25,
    });
  }
}
