import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import { DocumentoEstado } from '../entities/documento.entity';

function toOptionalBoolean(value: unknown): unknown {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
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
}

export class UploadNewVersionDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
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

export class DownloadDocumentoQueryDto {
  @ApiPropertyOptional({
    default: true,
    description: 'true para descarga (attachment), false para visualización en línea',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  attachment?: boolean;
}

export class DeleteDocumentoQueryDto {
  @ApiPropertyOptional({
    default: false,
    description: 'true para eliminar permanentemente el archivo en Alfresco',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  permanent?: boolean;
}
