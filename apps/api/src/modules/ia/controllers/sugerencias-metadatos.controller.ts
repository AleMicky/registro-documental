import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { ArchivoSubido } from '../../../common/uploads/archivo-subido';
import type { UploadedFilePayload } from '../../../integrations/alfresco';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { FormatosArchivoService } from '../../catalogos/services/formatos-archivo.service';
import { SugerirMetadatosDto } from '../dto';
import { SugerenciasMetadatosService } from '../services';
import type { SugerenciasMetadatos } from '../types';

@ApiTags('IA local')
@Protected()
@Controller('ia/sugerencias-metadatos')
export class SugerenciasMetadatosController {
  constructor(
    private readonly sugerencias: SugerenciasMetadatosService,
    private readonly formatosService: FormatosArchivoService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ArchivoSubido()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        expedienteId: { type: 'string', format: 'uuid' },
        parentFolderId: { type: 'string' },
      },
    },
  })
  @ApiOperation({
    summary:
      'Proponer los metadatos de un archivo leyéndolo con la IA local (no guarda nada)',
  })
  async sugerir(
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: SugerirMetadatosDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SugerenciasMetadatos> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }
    await this.formatosService.validarArchivo(file.originalname);
    return this.sugerencias.sugerir(file, dto, user);
  }
}
