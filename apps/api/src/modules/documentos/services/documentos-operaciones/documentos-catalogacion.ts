import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { buildCreateAudit } from '../../../../common';
import type { AuthenticatedUser } from '../../../auth';
import { ExpedienteEstado } from '../../../expedientes';
import type { CatalogarDocumentoDto } from '../../dto/catalogar-documento.dto';
import { Documento } from '../../entities/documento.entity';
import { extractVersionLabel } from '../../utils/documentos.helpers';
import { DocumentosOperacionesBase } from './documentos-operaciones.base';

export class DocumentosCatalogacion extends DocumentosOperacionesBase {
  async catalogar(
    dto: CatalogarDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const cleanNodeId = dto.alfrescoNodeId.trim();
    const existingByNode = await this.documentoRepo.findOne({
      where: { alfrescoNodeId: cleanNodeId },
    });
    if (existingByNode) {
      throw new ConflictException(
        'Este archivo de Alfresco ya cuenta con una ficha documental registrada.',
      );
    }

    const codigo = dto.codigo?.trim() || null;
    if (codigo) {
      const existingByCode = await this.documentoRepo.findOne({
        where: { codigo },
      });
      if (existingByCode) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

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
          `No se pueden asociar documentos a un expediente en estado ${expediente.estado}.`,
        );
      }
    }

    await this.alfrescoService.assertUserNodePermission(
      cleanNodeId,
      user,
      'edit',
    );
    const node = await this.alfrescoService.getNode(cleanNodeId);
    if (node.isFolder) {
      throw new BadRequestException(
        'Solo se pueden catalogar archivos, no carpetas.',
      );
    }

    await this.alfrescoService
      .updateNode(cleanNodeId, {
        title: dto.titulo.trim(),
        description: dto.descripcion?.trim(),
        properties: { 'cm:author': user.username },
      })
      .catch((err) => {
        this.logger.warn(
          `No se pudieron actualizar metadatos en Alfresco al catalogar ${cleanNodeId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      });

    const alfrescoPath = node.path?.name
      ? `${node.path.name}/${node.name}`
      : node.name;

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoDocumental: dto.tipoDocumental?.trim() ?? null,
      confidencialidad: dto.confidencialidad ?? null,
      nombreArchivo: node.name,
      mimeType: node.content?.mimeType || 'application/octet-stream',
      tamanoBytes: node.content?.sizeInBytes ?? 0,
      alfrescoNodeId: node.id,
      alfrescoPath,
      versionLabel: extractVersionLabel(node.properties),
      estado: await this.estadosService!.resolverEstadoNuevo(),
      ...buildCreateAudit(user),
    });

    const saved = await this.documentoRepo.save(entity);
    await this.alfrescoSyncService?.syncDocumentoFicha(saved, proyecto);
    await this.auditoriaService?.registrar({
      usuario: user.username,
      accion: 'DOCUMENTO_CATALOGADO',
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: { alfrescoNodeId: saved.alfrescoNodeId },
    });
    return saved;
  }
}
