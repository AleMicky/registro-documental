import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto, TransformOptionalBoolean } from '../../../common';
import {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';

function parseMetadatosInput(value: unknown): unknown {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed;
    } catch {
      return value;
    }
  }
  return value;
}

export class CreateDocumentoDto {
  @ApiPropertyOptional({
    description: 'UUID del expediente al que pertenece el documento',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de expediente debe ser un UUID válido.' })
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'RES-2026-045' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo?: string;

  @ApiProperty({ example: 'Resolución Administrativa N° 045/2026' })
  @IsString()
  @IsNotEmpty({ message: 'El título del documento es obligatorio.' })
  @MaxLength(255)
  titulo: string;

  @ApiPropertyOptional({ example: 'Documento aprobado por gerencia general.' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ example: 'Gerencia Legal' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @ApiPropertyOptional({ enum: DocumentoConfidencialidad })
  @IsOptional()
  @IsEnum(DocumentoConfidencialidad)
  confidencialidad?: DocumentoConfidencialidad;

  @ApiPropertyOptional({
    description: 'Nombre personalizado para almacenar el archivo en Alfresco',
    example: 'resolucion-045-2026.pdf',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombreArchivo?: string;

  @ApiPropertyOptional({
    description:
      'ID de carpeta padre en Alfresco (se ignora si se envía expedienteId)',
  })
  @IsOptional()
  @IsString()
  parentFolderId?: string;

  @ApiPropertyOptional({
    description:
      'Ruta relativa en Alfresco (solo cuando no se envía expedienteId)',
    example: 'Documentos/2026/Resoluciones',
  })
  @IsOptional()
  @IsString()
  relativePath?: string;

  @ApiPropertyOptional({ example: 'Carga inicial del documento' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({
    description:
      'Metadatos dinámicos parametrizables (objeto JSON o JSON serializado en multipart/form-data)',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @Transform(({ value }) => parseMetadatosInput(value))
  @IsObject({
    message: 'El campo "metadatos" debe ser un objeto JSON válido.',
  })
  metadatos?: Record<string, unknown>;
}

export class UpdateDocumentoDto {
  @ApiPropertyOptional({ example: 'Resolución Administrativa N° 045/2026 (Mod)' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El título no puede estar vacío.' })
  @MaxLength(255)
  titulo?: string;

  @ApiPropertyOptional({ example: 'Descripción actualizada' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ example: 'Gerencia Legal' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @ApiPropertyOptional({ enum: DocumentoConfidencialidad })
  @IsOptional()
  @IsEnum(DocumentoConfidencialidad)
  confidencialidad?: DocumentoConfidencialidad;

  @ApiPropertyOptional({ enum: DocumentoEstado })
  @IsOptional()
  @IsEnum(DocumentoEstado)
  estado?: DocumentoEstado;

  @ApiPropertyOptional({ example: 'resolucion-045-2026-v2.pdf' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre de archivo no puede estar vacío.' })
  @MaxLength(255)
  nombreArchivo?: string;

  @ApiPropertyOptional({
    description: 'Metadatos dinámicos actualizados',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @Transform(({ value }) => parseMetadatosInput(value))
  @IsObject({
    message: 'El campo "metadatos" debe ser un objeto JSON válido.',
  })
  metadatos?: Record<string, unknown>;
}

export class UploadNewVersionDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @TransformOptionalBoolean()
  @IsBoolean()
  majorVersion?: boolean;

  @ApiPropertyOptional({ example: 'Actualización con firma digital' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({ example: 'resolucion-045-2026-firmada.pdf' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombreArchivo?: string;
}

export class ListDocumentosQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  tipoDocumental?: string;

  @ApiPropertyOptional({ enum: DocumentoEstado })
  @IsOptional()
  @IsEnum(DocumentoEstado)
  estado?: DocumentoEstado;

  @ApiPropertyOptional({
    description: 'Búsqueda por código, título o nombre de archivo',
  })
  @IsOptional()
  @IsString()
  search?: string;
}

export class ListFolderDocumentosQueryDto {
  @ApiPropertyOptional({
    description: 'ID corto del sitio en Alfresco para construir enlaces a Share',
    example: 'biblioteca',
  })
  @IsOptional()
  @IsString()
  siteId?: string;
}

export class CatalogarDocumentoDto {
  @ApiProperty({
    description: 'ID del nodo ya existente en Alfresco',
    example: '8f2105b4-daaf-4874-9e8a-2152569d109b',
  })
  @IsString()
  @IsNotEmpty({ message: 'El ID del nodo en Alfresco es obligatorio.' })
  @MaxLength(128)
  alfrescoNodeId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de expediente debe ser un UUID válido.' })
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'RES-2026-045' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo?: string;

  @ApiProperty({ example: 'Resolución Administrativa N° 045/2026' })
  @IsString()
  @IsNotEmpty({ message: 'El título del documento es obligatorio.' })
  @MaxLength(255)
  titulo: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ example: 'Gerencia Legal' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @ApiPropertyOptional({ enum: DocumentoConfidencialidad })
  @IsOptional()
  @IsEnum(DocumentoConfidencialidad)
  confidencialidad?: DocumentoConfidencialidad;

  @ApiPropertyOptional({
    description: 'Metadatos dinámicos del documento',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @Transform(({ value }) => parseMetadatosInput(value))
  @IsObject({
    message: 'El campo "metadatos" debe ser un objeto JSON válido.',
  })
  metadatos?: Record<string, unknown>;
}

export class MoveDocumentoDto {
  @ApiPropertyOptional({
    description: 'UUID del expediente destino (si se mueve a un expediente)',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de expediente destino debe ser un UUID válido.' })
  expedienteId?: string;

  @ApiPropertyOptional({
    description: 'ID de la carpeta destino en Alfresco (si no se envía expedienteId)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  targetFolderId?: string;
}

export class BuscarDocumentosQueryDto {
  @ApiPropertyOptional({
    description: 'Texto libre para búsqueda full-text / OCR en Alfresco y metadatos',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({ example: 'Gerencia Legal' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ enum: DocumentoConfidencialidad })
  @IsOptional()
  @IsEnum(DocumentoConfidencialidad)
  confidencialidad?: DocumentoConfidencialidad;

  @ApiPropertyOptional({ enum: DocumentoEstado })
  @IsOptional()
  @IsEnum(DocumentoEstado)
  estado?: DocumentoEstado;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;

  @ApiPropertyOptional({
    description:
      'Filtros por metadatos dinámicos en formato JSON serializado (ej. {"gestion":"2026","organo_emisor":"Directorio"})',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  meta?: string;
}
