import { Injectable, OnModuleInit, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NodeAccessPolicyRegistry,
  type NodeAccessAction,
  type NodeAccessPolicy,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import { PermisosGranularesService } from '../../seguridad/services/permisos-granulares.service';
import { Documento } from '../entities/documento.entity';
import { DocumentosAccessService } from './documentos-access.service';

/** Aplica a `/alfresco/*` las mismas reglas que `/documentos`. */
@Injectable()
export class DocumentoNodeAccessPolicy
  implements NodeAccessPolicy, OnModuleInit
{
  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly registry: NodeAccessPolicyRegistry,
    private readonly accessService: DocumentosAccessService,
    private readonly permisosService: PermisosGranularesService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  getHidden(nodeIds: string[], user: AuthenticatedUser): Promise<Set<string>> {
    return this.accessService.getNodosOcultos(nodeIds, user);
  }

  async assert(
    nodeId: string,
    user: AuthenticatedUser,
    action: NodeAccessAction,
  ): Promise<void> {
    // Alfresco acepta NodeRef y sufijo de versión para el mismo nodo.
    const alfrescoNodeId = nodeId
      .trim()
      .replace(/^workspace:\/\/SpacesStore\//i, '')
      .split(';')[0];
    const documento = await this.documentoRepo.findOne({
      where: { alfrescoNodeId },
    });
    if (!documento) return;

    await this.accessService.assertConfidencialidadAccess(documento, user);

    if (action !== 'download' && action !== 'preview') return;

    await this.permisosService.assertPermiso(
      user,
      action === 'download' ? 'DESCARGAR' : 'CONSULTAR',
    );
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion:
        action === 'download'
          ? 'DOCUMENTO_DESCARGADO'
          : 'DOCUMENTO_VISUALIZADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: documento.id,
      recursoNombre: documento.titulo,
      detalle: { alfrescoNodeId },
    });
  }
}
