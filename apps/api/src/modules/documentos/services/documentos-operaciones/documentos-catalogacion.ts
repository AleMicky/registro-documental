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
import { resolverMetadatosCarga } from '../../utils/documentos-metadatos';
import { asignarCodigo, type ServiciosCodigo } from '../codigo-documento';
import { DocumentosOperacionesBase } from './documentos-operaciones.base';

export class DocumentosCatalogacion extends DocumentosOperacionesBase {
  constructor(
    private readonly codigos: ServiciosCodigo,
    ...base: ConstructorParameters<typeof DocumentosOperacionesBase>
  ) {
    super(...base);
  }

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

    const metadatos = resolverMetadatosCarga(dto, user, null);

    const estado = await this.estadosService!.resolverEstadoNuevo();
    const asignado = await asignarCodigo(this.codigos, {
      codigo,
      revision: await this.codigos.codificacionService?.getRevisionInicial(),
      folderId: node.parentId,
      valores: {
        ...metadatos.resolvedMetadatosExtra,
        proyectoCodigo:
          proyecto?.codigo ?? dto.proyectoCodigo?.trim().toUpperCase(),
        etapaCodigo: metadatos.resolvedEtapaCodigo,
        especialidadCodigo: metadatos.resolvedEspecialidadCodigo,
        tipoDocumental: metadatos.resolvedTipoDocumental,
        confidencialidad: metadatos.resolvedConfidencialidad,
        estado,
        responsable: metadatos.resolvedResponsable,
        fechaDocumento: dto.fechaNoIdentificada
          ? undefined
          : dto.fechaDocumento,
        elaboro: dto.elaboro,
        aprobo: dto.aprobo,
        codigoOrigen: dto.codigoOrigen,
      },
    });

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo: asignado.codigo,
      codigoBase: asignado.codigoBase,
      revision: asignado.revision,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      codigoOrigen: dto.codigoOrigen?.trim() || null,
      tipoDocumental: metadatos.resolvedTipoDocumental,
      especialidadCodigo: metadatos.resolvedEspecialidadCodigo,
      etapaCodigo: metadatos.resolvedEtapaCodigo,
      confidencialidad: metadatos.resolvedConfidencialidad,
      fechaDocumento: dto.fechaNoIdentificada
        ? null
        : (dto.fechaDocumento ?? null),
      fechaNoIdentificada: dto.fechaNoIdentificada ?? false,
      responsable: metadatos.resolvedResponsable,
      elaboro: dto.elaboro?.trim() || null,
      reviso: dto.reviso ?? [],
      aprobo: dto.aprobo?.trim() || null,
      evidenciaAprobacion: dto.evidenciaAprobacion?.trim() || null,
      palabrasClave: metadatos.resolvedPalabrasClave,
      proyectosRelacionados: dto.proyectosRelacionados ?? [],
      metadatosExtra: metadatos.resolvedMetadatosExtra,
      formatoExtension:
        node.name.split('.').pop()?.toUpperCase().slice(0, 20) || null,
      nombreArchivo: node.name,
      mimeType: node.content?.mimeType || 'application/octet-stream',
      tamanoBytes: node.content?.sizeInBytes ?? 0,
      alfrescoNodeId: node.id,
      alfrescoPath,
      versionLabel: extractVersionLabel(node.properties),
      estado,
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
