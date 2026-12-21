import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  DeletePermanentQueryDto,
  type PaginatedResponse,
  Protected,
} from '../../../common';
import type { UploadedFilePayload } from '../../../integrations/alfresco';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { CreateDocumentoDto } from '../dto/create-documento.dto';
import { ListDocumentosQueryDto } from '../dto/list-documentos.dto';
import { UpdateDocumentoDto } from '../dto/update-documento.dto';
import type { Documento } from '../entities/documento.entity';
import { DocumentosService } from '../services/documentos.service';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosController {
  constructor(private readonly documentosService: DocumentosService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'titulo'],
      properties: {
        file: { type: 'string', format: 'binary' },
        titulo: { type: 'string' },
        expedienteId: { type: 'string', format: 'uuid' },
        codigo: { type: 'string' },
        descripcion: { type: 'string' },
        tipoDocumental: { type: 'string' },
        area: { type: 'string' },
        confidencialidad: { type: 'string' },
        nombreArchivo: { type: 'string' },
        parentFolderId: { type: 'string' },
        relativePath: { type: 'string' },
        comment: { type: 'string' },
        metadatos: {
          type: 'string',
          description: 'JSON serializado con metadatos dinámicos',
        },
      },
    },
  })
  @ApiOperation({
    summary:
      'Registrar un documento en PostgreSQL y almacenar el archivo en Alfresco',
  })
  create(
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: CreateDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    return this.documentosService.create(file, dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Listar documentos con paginación y filtros' })
  findAll(
    @Query() query: ListDocumentosQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaginatedResponse<Documento>> {
    return this.documentosService.findAll(query, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de un documento registrado' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.documentosService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar metadatos de un documento y sincronizar con Alfresco',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.documentosService.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un documento de PostgreSQL y Alfresco' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.documentosService.remove(id, query.permanent ?? false, user);
  }
}
