import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { buildUpdateAudit } from '../../../../common';
import { carpetaContenedora } from '../../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../../auth';
import type { UpdateDocumentoDto } from '../../dto/update-documento.dto';
import { Documento } from '../../entities/documento.entity';
import { DocumentosBase } from './documentos.base';

export class DocumentosCambios extends DocumentosBase {
  async update(
    id: string,
    dto: UpdateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id);
    await this.accessService.assertConfidencialidadAccess(documento, user);

    if (
      !this.alfrescoService.isAppAdmin(user) &&
      (await this.estaRetirado(documento.estado))
    ) {
      throw new ForbiddenException(
        `No se puede editar un documento en estado ${documento.estado}.`,
      );
    }

    if (dto.estado !== undefined && dto.estado !== documento.estado) {
      await this.assertCambioDirectoDeEstado(documento.estado, dto.estado);
    }

    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );

    const nextTipoDocumental =
      dto.tipoDocumental !== undefined
        ? dto.tipoDocumental.trim() || null
        : documento.tipoDocumental;

    const needsAlfrescoSync =
      dto.nombreArchivo !== undefined ||
      dto.titulo !== undefined ||
      dto.descripcion !== undefined;

    if (needsAlfrescoSync) {
      const updatedNode = await this.alfrescoService.updateNode(
        documento.alfrescoNodeId,
        {
          name: dto.nombreArchivo?.trim(),
          title: dto.titulo?.trim(),
          description: dto.descripcion?.trim(),
        },
      );

      documento.nombreArchivo = updatedNode.name;
      if (updatedNode.path?.name) {
        documento.alfrescoPath = `${updatedNode.path.name}/${updatedNode.name}`;
      }
    }

    if (dto.titulo !== undefined) {
      documento.titulo = dto.titulo.trim();
    }
    if (dto.descripcion !== undefined) {
      documento.descripcion = dto.descripcion.trim();
    }
    if (dto.codigoOrigen !== undefined) {
      documento.codigoOrigen = dto.codigoOrigen.trim() || null;
    }
    if (dto.tipoDocumental !== undefined) {
      documento.tipoDocumental = nextTipoDocumental;
    }
    if (dto.especialidadCodigo !== undefined) {
      documento.especialidadCodigo =
        dto.especialidadCodigo.trim().toUpperCase() || null;
    }
    if (dto.etapaCodigo !== undefined) {
      documento.etapaCodigo = dto.etapaCodigo.trim().toUpperCase() || null;
    }
    if (dto.confidencialidad !== undefined) {
      documento.confidencialidad = dto.confidencialidad;
    }
    if (dto.estado !== undefined) {
      documento.estado = dto.estado;
    }
    if (dto.fechaNoIdentificada !== undefined) {
      documento.fechaNoIdentificada = dto.fechaNoIdentificada;
      if (dto.fechaNoIdentificada) documento.fechaDocumento = null;
    }
    if (dto.fechaDocumento !== undefined && !documento.fechaNoIdentificada) {
      documento.fechaDocumento = dto.fechaDocumento || null;
    }
    if (dto.responsable !== undefined) {
      documento.responsable = dto.responsable.trim() || null;
    }
    if (dto.elaboro !== undefined) {
      documento.elaboro = dto.elaboro.trim() || null;
    }
    if (dto.reviso !== undefined) {
      documento.reviso = dto.reviso;
    }
    if (dto.aprobo !== undefined) {
      documento.aprobo = dto.aprobo.trim() || null;
    }
    if (dto.evidenciaAprobacion !== undefined) {
      documento.evidenciaAprobacion = dto.evidenciaAprobacion.trim() || null;
    }
    if (dto.palabrasClave !== undefined) {
      documento.palabrasClave = dto.palabrasClave;
    }
    if (dto.proyectosRelacionados !== undefined) {
      documento.proyectosRelacionados = dto.proyectosRelacionados;
    }
    if (dto.metadatosExtra !== undefined) {
      documento.metadatosExtra = {
        ...(documento.metadatosExtra ?? {}),
        ...dto.metadatosExtra,
      };
    }

    Object.assign(documento, buildUpdateAudit(user));

    const saved = await this.documentoRepo.save(documento);
    await this.alfrescoSyncService?.syncDocumentoFicha(saved, {
      codigo: saved.expediente?.codigo,
      titulo: saved.expediente?.titulo,
    });
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_ACTUALIZADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        estado: saved.estado,
        confidencialidad: saved.confidencialidad,
      },
      nodosModificados: [saved.alfrescoNodeId],
    });
    return saved;
  }

  /** Reenvía la ficha a Alfresco tras un fallo de sincronización. */
  async resincronizar(
    id: string,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(id);
    await this.accessService.assertConfidencialidadAccess(documento, user);
    await this.alfrescoService.assertUserNodePermission(
      documento.alfrescoNodeId,
      user,
      'edit',
      { ownerUsername: documento.creadoPor },
    );
    await this.alfrescoSyncService?.syncDocumentoFicha(documento, {
      codigo: documento.expediente?.codigo,
      titulo: documento.expediente?.titulo,
    });
    return documento;
  }

  async remove(
    id: string,
    permanent = false,
    user?: AuthenticatedUser,
  ): Promise<void> {
    const documento = await this.accessService.findOne(id);

    if (user) {
      try {
        await this.alfrescoService.assertUserNodePermission(
          documento.alfrescoNodeId,
          user,
          'delete',
          { ownerUsername: documento.creadoPor },
        );
      } catch (error) {
        const isOwnerOrAdmin =
          this.alfrescoService.isAppAdmin(user) ||
          documento.creadoPor?.toLowerCase() === user.username.toLowerCase();
        if (!(error instanceof NotFoundException && isOwnerOrAdmin)) {
          throw error;
        }
      }
    }

    const carpeta = await carpetaContenedora(
      this.alfrescoService,
      documento.alfrescoNodeId,
    );
    try {
      await this.alfrescoService.deleteNode(
        documento.alfrescoNodeId,
        permanent,
      );
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
      this.logger.warn(
        `El nodo ${documento.alfrescoNodeId} ya no existía en Alfresco al eliminar documento ${id}.`,
      );
    }

    await this.documentoRepo.remove(documento);
    if (user) {
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_ELIMINADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: documento.id,
        recursoNombre: documento.titulo,
        detalle: { alfrescoNodeId: documento.alfrescoNodeId, permanent },
        nodosModificados: [carpeta],
      });
    }
  }

  /** Editar la ficha solo retira o reactiva; aprobar es tarea del flujo. */
  private async assertCambioDirectoDeEstado(
    actual: string,
    destino: string,
  ): Promise<void> {
    if (await this.estaRetirado(destino)) return;
    if (
      (await this.estaRetirado(actual)) &&
      destino === (await this.resolverEstadoNuevo())
    ) {
      return;
    }
    throw new BadRequestException(
      `No se puede pasar de "${actual}" a "${destino}" editando la ficha: use el flujo del documento.`,
    );
  }
}
