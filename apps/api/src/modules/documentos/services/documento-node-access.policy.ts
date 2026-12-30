import {
  Injectable,
  OnModuleInit,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NodeAccessPolicyRegistry,
  type NodeAccessAction,
  type NodeAccessPolicy,
  type NodoConAutor,
} from '../../../integrations/alfresco';
import { AuditoriaService, AutoriaNodosService } from '../../auditoria';
import { FormatosArchivoService } from '../../catalogos/services/formatos-archivo.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { AuthenticatedUser } from '../../auth';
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
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly parametros?: ParametrosRepositorioService,
    @Optional() private readonly formatos?: FormatosArchivoService,
    @Optional() private readonly autoria?: AutoriaNodosService,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  getHidden(nodeIds: string[], user: AuthenticatedUser): Promise<Set<string>> {
    return this.accessService.getNodosOcultos(nodeIds, user);
  }

  async assertFileAllowed(fileName: string): Promise<void> {
    await this.getFormatos().validarArchivo(fileName);
  }

  async assertRenameAllowed(current: string, next: string): Promise<void> {
    await this.getFormatos().validarRenombrado(current, next);
  }

  /** Sin ficha, sin parámetro o con nivel restringido: miniatura pequeña. */
  async allowsLargeThumbnail(nodeId: string): Promise<boolean> {
    const documento = await this.findByNode(nodeId);
    const nivel = documento?.confidencialidad;
    if (!nivel || !this.parametros) return false;

    const amplios = await this.parametros.getValor(
      'MINIATURA_AMPLIA_NIVELES',
      '',
    );
    if (!amplios.split(',').some((codigo) => codigo.trim() === nivel)) {
      return false;
    }
    const restringidos = await this.accessService.getNivelesRestringidos();
    return !restringidos.includes(nivel);
  }

  async assert(
    nodeId: string,
    user: AuthenticatedUser,
    action: NodeAccessAction,
  ): Promise<void> {
    const documento = await this.findByNode(nodeId);
    if (!documento) return;

    await this.accessService.assertConfidencialidadAccess(documento, user);

    if (action !== 'download' && action !== 'preview') return;

    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion:
        action === 'download'
          ? 'DOCUMENTO_DESCARGADO'
          : 'DOCUMENTO_VISUALIZADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: documento.id,
      recursoNombre: documento.titulo,
      detalle: { alfrescoNodeId: documento.alfrescoNodeId },
    });
  }

  async withRealAuthor<T extends NodoConAutor>(nodes: T[]): Promise<T[]> {
    return this.autoria ? this.autoria.conPersonaReal(nodes) : nodes;
  }

  private getFormatos(): FormatosArchivoService {
    if (!this.formatos) {
      throw new ServiceUnavailableException(
        'El catálogo de formatos no está disponible.',
      );
    }
    return this.formatos;
  }

  private findByNode(nodeId: string): Promise<Documento | null> {
    // Alfresco acepta NodeRef y sufijo de versión para el mismo nodo.
    const alfrescoNodeId = nodeId
      .trim()
      .replace(/^workspace:\/\/SpacesStore\//i, '')
      .split(';')[0];
    return this.documentoRepo.findOne({ where: { alfrescoNodeId } });
  }
}
