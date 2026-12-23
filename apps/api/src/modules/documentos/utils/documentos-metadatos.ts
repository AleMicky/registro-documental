import type { AuthenticatedUser } from '../../auth';
import type { CarpetaMetadatosService } from '../../repositorio/services/carpeta-metadatos.service';
import type { CreateDocumentoDto } from '../dto/create-documento.dto';
import {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';

type ConfiguracionCarpeta = Awaited<
  ReturnType<CarpetaMetadatosService['getEffectiveConfig']>
> | null;

/** Combina lo enviado con los valores por defecto de la carpeta. */
export function resolverMetadatosCarga(
  dto: CreateDocumentoDto,
  user: AuthenticatedUser,
  folderMetaDefaults: ConfiguracionCarpeta,
) {
  const resolvedTipoDocumental =
    dto.tipoDocumental?.trim().toUpperCase() ||
    folderMetaDefaults?.defaultTipoDocumental?.trim().toUpperCase() ||
    null;
  const resolvedEspecialidadCodigo =
    dto.especialidadCodigo?.trim().toUpperCase() ||
    folderMetaDefaults?.defaultEspecialidadCodigo?.trim().toUpperCase() ||
    null;
  const resolvedEtapaCodigo =
    dto.etapaCodigo?.trim().toUpperCase() ||
    folderMetaDefaults?.defaultEtapaCodigo?.trim().toUpperCase() ||
    null;
  const resolvedConfidencialidad =
    dto.confidencialidad ??
    (folderMetaDefaults?.defaultConfidencialidad as DocumentoConfidencialidad | null) ??
    null;
  const resolvedEstado =
    (folderMetaDefaults?.defaultEstado as DocumentoEstado | null) ??
    DocumentoEstado.ACTIVO;
  const resolvedResponsable =
    dto.responsable?.trim() ||
    folderMetaDefaults?.defaultResponsable?.trim() ||
    user.username;
  const resolvedPalabrasClave =
    dto.palabrasClave && dto.palabrasClave.length > 0
      ? dto.palabrasClave
      : (folderMetaDefaults?.defaultPalabrasClave ?? []);

  const resolvedMetadatosExtra = {
    ...(folderMetaDefaults?.valoresPorDefecto ?? {}),
    ...(dto.metadatosExtra ?? {}),
  };

  return {
    resolvedTipoDocumental,
    resolvedEspecialidadCodigo,
    resolvedEtapaCodigo,
    resolvedConfidencialidad,
    resolvedEstado,
    resolvedResponsable,
    resolvedPalabrasClave,
    resolvedMetadatosExtra,
  };
}
