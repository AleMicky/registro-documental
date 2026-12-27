import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { parseBooleanInput } from '../utils/metadatos-transform.util';

export class BuscarDocumentosQueryDto {
  @ApiPropertyOptional({
    description:
      'Texto libre para búsqueda full-text / OCR en Alfresco y ficha',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({ example: 'MEM' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ example: 'CIV' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  especialidadCodigo?: string;

  @ApiPropertyOptional({ example: 'ET04' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  etapaCodigo?: string;

  @ApiPropertyOptional({ example: 'INTERNO' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  confidencialidad?: string;

  @ApiPropertyOptional({ example: 'VIGENTE' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  estado?: string;

  @ApiPropertyOptional({ example: 'RV00' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  revision?: string;

  @ApiPropertyOptional({
    description: 'Si es true, filtra únicamente documentos vigentes',
    default: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseBooleanInput(value))
  @IsBoolean()
  soloVigentes?: boolean;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsDateString()
  fechaDesde?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  fechaHasta?: string;

  @ApiPropertyOptional({
    description:
      'Palabra clave (expande automáticamente sinónimos del catálogo)',
    example: 'Tubería de presión',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  palabraClave?: string;

  @ApiPropertyOptional({ example: 'PRY-002' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  proyectoRelacionado?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
