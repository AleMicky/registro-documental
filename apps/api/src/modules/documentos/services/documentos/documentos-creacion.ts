import { openAsBlob } from 'node:fs';
import { resolverDestinoCarga } from '../../utils/documentos-destino';
import { resolverMetadatosCarga } from '../../utils/documentos-metadatos';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { buildCreateAudit } from '../../../../common';
import { type UploadedFilePayload } from '../../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../../auth';
import type { CreateDocumentoDto } from '../../dto/create-documento.dto';
import { Documento } from '../../entities/documento.entity';
import { extractVersionLabel } from '../../utils/documentos.helpers';
import { DocumentosBase } from './documentos.base';

export class DocumentosCreacion extends DocumentosBase {
  async create(
    file: UploadedFilePayload,
    dto: CreateDocumentoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    let codigo = dto.codigo?.trim().toUpperCase() || null;
    let codigoBase: string | null = null;
    let revision =
      dto.revision?.trim().toUpperCase() || (await this.getRevisionInicial());

    if (codigo) {
      const existing = await this.documentoRepo.findOne({ where: { codigo } });
      if (existing) {
        throw new ConflictException(
          `Ya existe un documento registrado con el código "${codigo}".`,
        );
      }
    }

    const {
      targetParentId,
      targetRelativePath,
      proyectoCodigo,
      proyectoNombre,
    } = await resolverDestinoCarga(
      {
        alfrescoService: this.alfrescoService,
        expedientesService: this.expedientesService,
      },
      dto,
      user,
    );

    const folderMetaDefaults =
      targetParentId && this.carpetaMetadatosService
        ? await this.carpetaMetadatosService
            .getEffectiveConfig(targetParentId)
            .catch(() => null)
        : null;

    const {
      resolvedTipoDocumental,
      resolvedEspecialidadCodigo,
      resolvedEtapaCodigo,
      resolvedConfidencialidad,
      resolvedEstado,
      resolvedResponsable,
      resolvedPalabrasClave,
      resolvedMetadatosExtra,
    } = resolverMetadatosCarga(dto, user, folderMetaDefaults);

    if (this.codificacionDinamicaService) {
      const codOptions = {
        folderId: targetParentId,
        esquemaId: folderMetaDefaults?.esquemaCodificacionId ?? undefined,
      };
      const esquemaActivo =
        await this.codificacionDinamicaService.getEsquemaActivo(codOptions);
      if (esquemaActivo) {
        const valoresCodificacion: Record<string, unknown> = {
          ...resolvedMetadatosExtra,
          proyectoCodigo,
          etapaCodigo: resolvedEtapaCodigo,
          especialidadCodigo: resolvedEspecialidadCodigo,
          tipoDocumental: resolvedTipoDocumental,
          confidencialidad: resolvedConfidencialidad,
          estado: resolvedEstado,
          responsable: resolvedResponsable,
          fechaDocumento: dto.fechaNoIdentificada
            ? undefined
            : dto.fechaDocumento,
          elaboro: dto.elaboro,
          aprobo: dto.aprobo,
          codigoOrigen: dto.codigoOrigen,
        };
        const previewCheck =
          await this.codificacionDinamicaService.previewDinamico(
            valoresCodificacion,
            codOptions,
          );
        // Sin los datos del formato quedaría sin código: no se registra.
        if (!previewCheck.listoParaGenerar && !codigo) {
          throw new BadRequestException(
            `Faltan datos para generar el código: ${previewCheck.faltantes.join(', ')}.`,
          );
        }
        if (previewCheck.listoParaGenerar) {
          const generated =
            await this.codificacionDinamicaService.reservarDinamico(
              valoresCodificacion,
              codOptions,
            );
          codigoBase = generated.codigoBase;
          revision = generated.revision;
          codigo = generated.codigoCompleto;
        }
      }
    } else if (
      !codigo &&
      this.codificacionService &&
      proyectoCodigo &&
      resolvedEtapaCodigo &&
      resolvedEspecialidadCodigo &&
      resolvedTipoDocumental
    ) {
      const generated = await this.codificacionService.reservarCodigo({
        proyectoCodigo,
        etapaCodigo: resolvedEtapaCodigo,
        especialidadCodigo: resolvedEspecialidadCodigo,
        tipoDocumentalCodigo: resolvedTipoDocumental,
      });
      codigoBase = generated.codigoBase;
      revision = generated.revision;
      codigo = generated.codigoCompleto;
    }

    const formatoExtension = this.codificacionService
      ? this.codificacionService.extractExtension(file.originalname)
      : file.originalname.split('.').pop()?.toUpperCase().slice(0, 20) || 'BIN';

    const resolvedFileName =
      dto.nombreArchivo?.trim() ||
      (codigoBase && this.codificacionService
        ? this.codificacionService.normalizarNombreArchivo(
            codigoBase,
            revision,
            file.originalname,
          )
        : file.originalname);

    const uploadedNode = await this.alfrescoService.uploadDocument({
      content: await openAsBlob(file.path, { type: file.mimetype }),
      originalName: file.originalname,
      mimeType: file.mimetype,
      parentId: targetParentId,
      name: resolvedFileName,
      relativePath: targetRelativePath,
      title: dto.titulo.trim(),
      description: dto.descripcion?.trim(),
      autoRename: true,
      comment: dto.comment?.trim(),
      properties: {
        'cm:author': user.username,
      },
    });

    const alfrescoPath = uploadedNode.path?.name
      ? `${uploadedNode.path.name}/${uploadedNode.name}`
      : uploadedNode.name;

    const versionLabel = extractVersionLabel(uploadedNode.properties);

    const entity = this.documentoRepo.create({
      expedienteId: dto.expedienteId ?? null,
      codigo,
      codigoBase,
      revision,
      codigoOrigen: dto.codigoOrigen?.trim() || null,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      tipoDocumental: resolvedTipoDocumental,
      especialidadCodigo: resolvedEspecialidadCodigo,
      etapaCodigo: resolvedEtapaCodigo,
      confidencialidad: resolvedConfidencialidad,
      fechaDocumento: dto.fechaNoIdentificada
        ? null
        : (dto.fechaDocumento ?? null),
      fechaNoIdentificada: dto.fechaNoIdentificada ?? false,
      responsable: resolvedResponsable,
      elaboro: dto.elaboro?.trim() || null,
      reviso: dto.reviso ?? [],
      aprobo: dto.aprobo?.trim() || null,
      evidenciaAprobacion: dto.evidenciaAprobacion?.trim() || null,
      formatoExtension,
      palabrasClave: resolvedPalabrasClave,
      proyectosRelacionados: dto.proyectosRelacionados ?? [],
      metadatosExtra: resolvedMetadatosExtra,
      nombreArchivo: uploadedNode.name,
      mimeType:
        uploadedNode.content?.mimeType ||
        file.mimetype ||
        'application/octet-stream',
      tamanoBytes: uploadedNode.content?.sizeInBytes ?? file.size,
      alfrescoNodeId: uploadedNode.id,
      alfrescoPath,
      versionLabel,
      estado: resolvedEstado,
      ...buildCreateAudit(user),
    });

    try {
      const saved = await this.documentoRepo.save(entity);
      await this.alfrescoSyncService?.syncDocumentoFicha(saved, {
        codigo: proyectoCodigo,
        titulo: proyectoNombre,
      });
      await this.auditoriaService?.registrar({
        usuario: user.username,
        accion: 'DOCUMENTO_CREADO',
        recursoTipo: 'DOCUMENTO',
        recursoId: saved.id,
        recursoNombre: saved.titulo,
        detalle: {
          alfrescoNodeId: saved.alfrescoNodeId,
          nombreArchivo: saved.nombreArchivo,
          codigo: saved.codigo,
          especialidadCodigo: saved.especialidadCodigo,
          etapaCodigo: saved.etapaCodigo,
          proyectoNombre,
          confidencialidad: saved.confidencialidad,
        },
      });
      return saved;
    } catch (error) {
      await this.cleanupAlfrescoNode(uploadedNode.id);
      throw error;
    }
  }
}
