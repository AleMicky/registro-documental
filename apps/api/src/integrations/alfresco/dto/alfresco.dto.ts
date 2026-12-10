import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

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

export class ListChildrenQueryDto {
  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skipCount?: number = 0;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  maxItems?: number = 50;

  @ApiPropertyOptional({
    description: 'Ruta relativa dentro del nodo padre',
    example: '2026/Expedientes',
  })
  @IsOptional()
  @IsString()
  relativePath?: string;

  @ApiPropertyOptional({
    description: 'Filtro AFTS/Alfresco where (ej. "(isFile=true)")',
    example: '(isFile=true)',
  })
  @IsOptional()
  @IsString()
  where?: string;
}

export class CreateFolderDto {
  @ApiProperty({ example: 'EXP-2026-001' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la carpeta es obligatorio.' })
  name: string;

  @ApiPropertyOptional({
    description: 'ID del nodo padre en Alfresco (por defecto ALFRESCO_ROOT_NODE_ID)',
    example: '-root-',
  })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({
    description: 'Ruta relativa a crear automáticamente si no existe',
    example: 'Expedientes/2026',
  })
  @IsOptional()
  @IsString()
  relativePath?: string;

  @ApiPropertyOptional({ example: 'Expediente 001' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Documentación respaldatoria del expediente' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  autoRename?: boolean;

  @ApiPropertyOptional({
    description: 'Propiedades adicionales del modelo de contenido de Alfresco',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  properties?: Record<string, unknown>;
}

export class UploadDocumentDto {
  @ApiPropertyOptional({
    description: 'ID del nodo padre en Alfresco (por defecto ALFRESCO_ROOT_NODE_ID)',
  })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({
    description: 'Nombre personalizado para el archivo en Alfresco',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Ruta relativa dentro del nodo padre (se crea si no existe)',
    example: 'Expedientes/2026/EXP-001',
  })
  @IsOptional()
  @IsString()
  relativePath?: string;

  @ApiPropertyOptional({ example: 'Resolución Administrativa 045/2026' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Documento firmado digitalmente' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  autoRename?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  overwrite?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  majorVersion?: boolean;

  @ApiPropertyOptional({ example: 'Carga inicial del documento' })
  @IsOptional()
  @IsString()
  comment?: string;
}

export class UpdateNodeDto {
  @ApiPropertyOptional({ example: 'documento-renombrado.pdf' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre no puede estar vacío.' })
  name?: string;

  @ApiPropertyOptional({ example: 'Nuevo título' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Descripción actualizada' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Propiedades adicionales del nodo',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  properties?: Record<string, unknown>;
}

export class UpdateContentQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  majorVersion?: boolean;

  @ApiPropertyOptional({ example: 'Actualización con correcciones' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({ example: 'archivo-v2.pdf' })
  @IsOptional()
  @IsString()
  name?: string;
}

export class DownloadContentQueryDto {
  @ApiPropertyOptional({
    default: true,
    description: 'true para descarga (attachment), false para vista en línea',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  attachment?: boolean;
}

export class DeleteNodeQueryDto {
  @ApiPropertyOptional({
    default: false,
    description: 'true para eliminar permanentemente sin pasar por papelera',
  })
  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  permanent?: boolean;
}

export class SearchNodesQueryDto {
  @ApiProperty({
    description: 'Consulta AFTS de Alfresco (ej. "cm:name:*contrato*" o texto libre)',
    example: 'resolucion',
  })
  @IsString()
  @IsNotEmpty({ message: 'El término de búsqueda es obligatorio.' })
  query: string;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skipCount?: number = 0;

  @ApiPropertyOptional({ default: 25, minimum: 1, maximum: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  maxItems?: number = 25;
}
