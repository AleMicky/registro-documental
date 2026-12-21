import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';
import { parseMetadatosInput } from './metadatos.transform';

export class UpdateDocumentoDto {
  @ApiPropertyOptional({
    example: 'Resolución Administrativa N° 045/2026 (Mod)',
  })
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
