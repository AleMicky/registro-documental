import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { iaHabilitada } from '../../../config';
import {
  AlfrescoService,
  type UploadedFilePayload,
} from '../../../integrations/alfresco';
import { OllamaService } from '../../../integrations/ollama';
import { TextoDocumentoService } from '../../../integrations/texto-documento';
import type { AuthenticatedUser } from '../../auth';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { resolverDestinoCarga } from '../../documentos/utils/documentos-destino';
import { ExpedientesService } from '../../expedientes';
import type { SugerirMetadatosDto } from '../dto';
import type { SugerenciasMetadatos } from '../types';
import {
  construirEsquema,
  construirMensaje,
  INSTRUCCIONES,
} from '../utils/peticion-sugerencia';
import { recortarTexto } from '../utils/recortar-texto';
import { validarSugerencia } from '../utils/validar-sugerencia';
import { CamposSugeriblesService } from './campos-sugeribles.service';

const MAX_TOKENS_RESPUESTA = 1024;

/** Propone la ficha de un archivo aún no guardado. No registra nada. */
@Injectable()
export class SugerenciasMetadatosService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly expedientesService: ExpedientesService,
    private readonly camposSugeribles: CamposSugeriblesService,
    private readonly textoDocumento: TextoDocumentoService,
    private readonly ollama: OllamaService,
    private readonly parametros: ParametrosRepositorioService,
    private readonly config: ConfigService,
  ) {}

  async sugerir(
    file: UploadedFilePayload,
    dto: SugerirMetadatosDto,
    user: AuthenticatedUser,
  ): Promise<SugerenciasMetadatos> {
    if (!iaHabilitada(this.config)) {
      throw new ServiceUnavailableException(
        'La sugerencia de metadatos con IA está desactivada.',
      );
    }

    // Mismo permiso que para subir el archivo a esa carpeta.
    const { targetParentId } = await resolverDestinoCarga(
      {
        alfrescoService: this.alfrescoService,
        expedientesService: this.expedientesService,
      },
      dto,
      user,
    );
    const [modelo, contexto, maximo, campos] = await Promise.all([
      this.parametros.getRequerido('IA_MODELO'),
      this.parametros.getNumero('IA_CONTEXTO_TOKENS', 8192),
      this.parametros.getNumero('IA_MAX_CARACTERES', 12000),
      this.camposSugeribles.listar(targetParentId),
    ]);
    if (!campos.length) {
      return { valores: {}, modelo, ocr: false, recortado: false };
    }

    const extraido = await this.textoDocumento.extraer(file);
    if (!extraido.texto) {
      throw new UnprocessableEntityException(
        'No se encontró texto legible en el archivo; complete la ficha a mano.',
      );
    }
    const { texto, recortado } = recortarTexto(extraido.texto, maximo);
    // Multer entrega el nombre en latin1.
    const nombre = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const respuesta = await this.ollama.generarJson({
      modelo,
      contexto,
      maxTokens: MAX_TOKENS_RESPUESTA,
      instrucciones: INSTRUCCIONES,
      mensaje: construirMensaje(campos, nombre, texto),
      esquema: construirEsquema(campos),
    });

    return {
      valores: validarSugerencia(campos, respuesta, `${nombre}\n${texto}`),
      modelo,
      ocr: extraido.ocr,
      recortado,
    };
  }
}
