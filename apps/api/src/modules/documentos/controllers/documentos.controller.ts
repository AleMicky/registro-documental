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
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  DeletePermanentQueryDto,
  type PaginatedResponse,
  Protected,
} from '../../../common';
import type { UploadedFilePayload } from '../../../integrations/alfresco';
import { CurrentUser, type AuthenticatedUser } from '../../auth';
import { FormatosArchivoService } from '../../catalogos/services/formatos-archivo.service';
import { CreateDocumentoDto } from '../dto/create-documento.dto';
import { ListDocumentosQueryDto } from '../dto/list-documentos.dto';
import { UpdateDocumentoDto } from '../dto/update-documento.dto';
import type { Documento } from '../entities/documento.entity';
import { DocumentosService } from '../services/documentos.service';
import { ArchivoSubido } from '../../../common/uploads/archivo-subido';

@ApiTags('Documentos')
@Protected()
@Controller('documentos')
export class DocumentosController {
  constructor(
    private readonly documentosService: DocumentosService,
    private readonly formatosService: FormatosArchivoService,
  ) {}

  @Post()
  @ArchivoSubido()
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
        confidencialidad: { type: 'string' },
        nombreArchivo: { type: 'string' },
        parentFolderId: { type: 'string' },
        comment: { type: 'string' },
      },
    },
  })
  @ApiOperation({
    summary:
      'Registrar un documento en PostgreSQL y almacenar el archivo en Alfresco',
  })
  async create(
    @UploadedFile() file: UploadedFilePayload | undefined,
    @Body() dto: CreateDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    if (!file) {
      throw new BadRequestException(
        'Debe adjuntar un archivo en el campo "file".',
      );
    }

    await this.formatosService.validarArchivo(file.originalname);
    if (dto.nombreArchivo?.trim()) {
      await this.formatosService.validarArchivo(dto.nombreArchivo);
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
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    if (dto.nombreArchivo !== undefined) {
      const actual = await this.documentosService.findOne(id, user);
      await this.formatosService.validarRenombrado(
        actual.nombreArchivo,
        dto.nombreArchivo,
      );
    }
    return this.documentosService.update(id, dto, user);
  }

  @Post(':id/sincronizar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reintentar el envío de la ficha documental a Alfresco',
  })
  resincronizar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Documento> {
    return this.documentosService.resincronizar(id, user);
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
