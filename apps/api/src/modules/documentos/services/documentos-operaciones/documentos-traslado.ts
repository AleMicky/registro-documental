import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { buildUpdateAudit } from '../../../../common';
import { carpetaContenedora } from '../../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../../auth';
import { ExpedienteEstado } from '../../../expedientes';
import type { MoveDocumentoDto } from '../../dto/catalogar-documento.dto';
import { Documento } from '../../entities/documento.entity';
import { DocumentosOperacionesBase } from './documentos-operaciones.base';

export class DocumentosTraslado extends DocumentosOperacionesBase {
  async mover(
    id: string,
    dto: MoveDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id, user);

    if (
      !this.alfrescoService.isAppAdmin(user) &&
      (await this.estaRetirado(documento.estado))
    ) {
      throw new ForbiddenException(
        `No se puede mover un documento en estado ${documento.estado}.`,
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    let targetFolderId = dto.targetFolderId?.trim();
    let nextExpedienteId: string | null = documento.expedienteId;

    let proyecto: { codigo?: string; titulo?: string } | undefined;
    if (dto.expedienteId) {
      const expediente = await this.expedientesService.findOne(
        dto.expedienteId,
        user,
      );
      proyecto = expediente;
      if (
        (expediente.estado === ExpedienteEstado.CERRADO ||
          expediente.estado === ExpedienteEstado.ARCHIVADO) &&
        !this.alfrescoService.isAppAdmin(user)
      ) {
        throw new ForbiddenException(
          `No se pueden mover documentos hacia un expediente en estado ${expediente.estado}.`,
        );
      }
      if (!expediente.alfrescoFolderId) {
        throw new BadRequestException(
          'El expediente destino no tiene una carpeta asociada en Alfresco.',
        );
      }
      targetFolderId = expediente.alfrescoFolderId;
      nextExpedienteId = expediente.id;
    } else if (targetFolderId) {
      nextExpedienteId = null;
    } else {
      throw new BadRequestException(
        'Debe indicar un expediente destino o una carpeta destino en Alfresco.',
      );
    }

    await this.alfrescoService.assertUserNodePermission(
      targetFolderId,
      user,
      'create',
    );

    const origen = await carpetaContenedora(
      this.alfrescoService,
      documento.alfrescoNodeId,
    );
    const movedNode = await this.alfrescoService.moveNode(
      documento.alfrescoNodeId,
      targetFolderId,
    );

    documento.expedienteId = nextExpedienteId;
    documento.nombreArchivo = movedNode.name || documento.nombreArchivo;
    if (movedNode.path?.name) {
      documento.alfrescoPath = `${movedNode.path.name}/${movedNode.name}`;
    }
    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);
    await this.alfrescoSyncService?.syncDocumentoFicha(saved, proyecto);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_MOVIDO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        expedienteId: saved.expedienteId,
        alfrescoPath: saved.alfrescoPath,
      },
      nodosModificados: [saved.alfrescoNodeId, origen, targetFolderId],
    });
    return saved;
  }
}
