import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';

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
}
