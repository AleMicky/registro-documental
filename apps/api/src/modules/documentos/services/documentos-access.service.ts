import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { NivelesConfidencialidadService } from '../../catalogos/services/niveles-confidencialidad.service';
import { Documento } from '../entities/documento.entity';

@Injectable()
export class DocumentosAccessService {
  private readonly reservadaRoles: Set<string>;

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
    private readonly nivelesService: NivelesConfidencialidadService,
    @Optional() private readonly configService?: ConfigService,
  ) {
    const rawRoles =
      this.configService?.get<string>(
        'CONFIDENCIALIDAD_RESERVADA_ROLES',
        'registro_admin,registro_reservado',
      ) ?? 'registro_admin,registro_reservado';
    this.reservadaRoles = new Set(
      rawRoles
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
    );
  }

  /** Niveles marcados en el catálogo con `requiereAutorizacionEspecial`. */
  async getNivelesRestringidos(): Promise<string[]> {
    const niveles = await this.nivelesService.list();
    return niveles
      .filter((nivel) => nivel.requiereAutorizacionEspecial)
      .map((nivel) => nivel.codigo);
  }

  /** Nodos de Alfresco cuyo nombre y ficha no debe ver el usuario. */
  async getNodosOcultos(
    nodeIds: string[],
    user: AuthenticatedUser,
  ): Promise<Set<string>> {
    if (nodeIds.length === 0 || this.canReadReservada(user)) return new Set();

    const restringidos = await this.getNivelesRestringidos();
    if (restringidos.length === 0) return new Set();

    const docs = await this.documentoRepo.find({
      where: {
        alfrescoNodeId: In(nodeIds),
        confidencialidad: In(restringidos),
      },
    });
    return new Set(
      docs
        .filter((doc) => !this.canReadReservada(user, doc.creadoPor))
        .map((doc) => doc.alfrescoNodeId),
    );
  }

  canReadReservada(
    user: AuthenticatedUser,
    ownerUsername?: string | null,
  ): boolean {
    if (this.alfrescoService.isAppAdmin(user)) return true;
    if (
      ownerUsername &&
      ownerUsername.trim().toLowerCase() === user.username.trim().toLowerCase()
    ) {
      return true;
    }
    return (user.roles ?? []).some((role) => this.reservadaRoles.has(role));
  }

  async assertConfidencialidadAccess(
    documento: Documento,
    user: AuthenticatedUser,
  ): Promise<void> {
    const nivel = documento.confidencialidad;
    if (!nivel || this.canReadReservada(user, documento.creadoPor)) return;

    const restringidos = await this.getNivelesRestringidos();
    if (restringidos.includes(nivel)) {
      throw new ForbiddenException(
        `Este documento tiene clasificación ${nivel} y requiere permisos especiales para su consulta.`,
      );
    }
  }

  async assertPuedeEditar(
    documento: Documento,
    user: AuthenticatedUser,
  ): Promise<void> {
    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );
  }

  async findOne(id: string, user?: AuthenticatedUser): Promise<Documento> {
    const documento = await this.documentoRepo.findOne({
      where: { id },
      relations: { expediente: true },
    });

    if (!documento) {
      throw new NotFoundException(
        `No se encontró el documento con ID "${id}".`,
      );
    }

    if (user) {
      await this.assertConfidencialidadAccess(documento, user);
      await this.alfrescoService.assertUserNodePermission(
        documento.alfrescoNodeId,
        user,
        'read',
        { ownerUsername: documento.creadoPor },
      );
    }

    return documento;
  }
}
