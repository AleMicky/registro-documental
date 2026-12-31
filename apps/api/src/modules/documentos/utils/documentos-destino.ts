import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuthenticatedUser } from '../../auth';
import { ExpedienteEstado } from '../../expedientes/entities/expediente.entity';
import type { ExpedientesService } from '../../expedientes/expedientes.service';
import type { CreateDocumentoDto } from '../dto/create-documento.dto';

/** Carpeta destino de una carga, validando el permiso de escritura. */
export async function resolverDestinoCarga(
  deps: {
    alfrescoService: AlfrescoService;
    expedientesService: ExpedientesService;
  },
  dto: Pick<
    CreateDocumentoDto,
    'expedienteId' | 'parentFolderId' | 'proyectoCodigo'
  >,
  user: AuthenticatedUser,
) {
  let targetParentId = dto.parentFolderId;
  let targetRelativePath: string | undefined;
  let proyectoCodigo: string | null =
    dto.proyectoCodigo?.trim().toUpperCase() || null;
  let proyectoNombre: string | null = null;

  if (dto.expedienteId) {
    const expediente = await deps.expedientesService.findOne(
      dto.expedienteId,
      user,
    );
    proyectoCodigo = expediente.codigo;
    proyectoNombre = expediente.titulo;
    if (
      (expediente.estado === ExpedienteEstado.CERRADO ||
        expediente.estado === ExpedienteEstado.ARCHIVADO) &&
      !deps.alfrescoService.isAppAdmin(user)
    ) {
      throw new ForbiddenException(
        `No se pueden cargar documentos en un expediente en estado ${expediente.estado}.`,
      );
    }
    if (!expediente.alfrescoFolderId) {
      throw new BadRequestException(
        'El expediente indicado no tiene una carpeta asociada en Alfresco.',
      );
    }
    await deps.alfrescoService.assertUserNodePermission(
      expediente.alfrescoFolderId,
      user,
      'create',
      { ownerUsername: expediente.creadoPor },
    );
    targetParentId = expediente.alfrescoFolderId;
  } else if (targetParentId) {
    const permissions = await deps.alfrescoService.checkUserFolderPermissions(
      targetParentId,
      user.username,
      undefined,
      user.roles,
    );
    if (!permissions.canUpload) {
      throw new ForbiddenException(permissions.reason);
    }
  } else {
    const currentYear = new Date().getFullYear();
    targetRelativePath = `Documentos/${currentYear}`;
  }

  return {
    targetParentId,
    targetRelativePath,
    proyectoCodigo,
    proyectoNombre,
  };
}
