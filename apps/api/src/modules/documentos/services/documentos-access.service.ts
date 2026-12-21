import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import {
  Documento,
  DocumentoConfidencialidad,
} from '../entities/documento.entity';

@Injectable()
export class DocumentosAccessService {
  private readonly reservadaRoles: Set<string>;

  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    private readonly alfrescoService: AlfrescoService,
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

  assertConfidencialidadAccess(
    documento: Documento,
    user: AuthenticatedUser,
  ): void {
    if (
      documento.confidencialidad === DocumentoConfidencialidad.RESERVADA &&
      !this.canReadReservada(user, documento.creadoPor)
    ) {
      throw new ForbiddenException(
        'Este documento tiene clasificación RESERVADA y requiere permisos especiales para su consulta.',
      );
    }
  }

  async findOne(id: string, user?: AuthenticatedUser): Promise<Documento> {
    const documento = await this.documentoRepo.findOne({
      where: { id },
      relations: { expediente: true },
    });

    if (!documento) {
      throw new NotFoundException(`No se encontró el documento con ID "${id}".`);
    }

    if (user) {
      this.assertConfidencialidadAccess(documento, user);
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
