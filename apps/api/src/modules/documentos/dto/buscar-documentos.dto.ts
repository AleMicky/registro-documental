import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ORDENES_BUSQUEDA, type OrdenBusqueda } from '../utils/busqueda-orden';
import {
  parseBooleanInput,
  parseJsonObjectInput,
} from '../utils/metadatos-transform.util';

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

  @ApiPropertyOptional({
    description: 'Identificador del sitio de Alfresco',
    example: 'prueba-integral',
  })
  @IsOptional()
  @Matches(/^[\w.-]{1,120}$/, { message: 'El sitio no es válido.' })
  sitio?: string;

  @ApiPropertyOptional({
    description: 'Una o varias extensiones separadas por comas',
    example: 'PDF,DOCX',
  })
  @IsOptional()
  @Matches(/^\.?[A-Za-z0-9]{1,20}(,\.?[A-Za-z0-9]{1,20}){0,99}$/, {
    message: 'La extensión solo admite letras y números.',
  })
  extension?: string;

  @ApiPropertyOptional({
    description:
      'JSON con filtros por clave del catálogo de metadatos (campos de sistema o propios de un sitio). Una lista de valores busca cualquiera de ellos',
    example: '{"codigoOrigen":"INF-12","tipoDocumental":["ACTA","INFORME"]}',
  })
  @IsOptional()
  // Un JSON inválido queda como texto para que la validación lo rechace.
  @Transform(({ value }) => parseJsonObjectInput(value) ?? value)
  @IsObject({ message: 'Los metadatos deben ser un objeto JSON.' })
  metadatos?: Record<string, unknown>;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;

  @ApiPropertyOptional({ enum: ORDENES_BUSQUEDA, default: 'relevancia' })
  @IsOptional()
  @IsIn(ORDENES_BUSQUEDA, { message: 'El orden no es válido.' })
  orden?: OrdenBusqueda;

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
