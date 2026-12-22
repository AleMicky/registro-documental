import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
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
import {
  parseBooleanInput,
  parseJsonObjectInput,
  parseStringArrayInput,
} from '../utils/metadatos-transform.util';

export class UpdateDocumentoDto {
  @ApiPropertyOptional({
    example: 'Memoria de cálculo estructural casa de máquinas (Rev)',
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

  @ApiPropertyOptional({ example: 'DOC-HIST-2019-014' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  codigoOrigen?: string;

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

  @ApiPropertyOptional({
    description: 'Código parametrizable desde cat_niveles_confidencialidad',
    example: 'INTERNO',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  confidencialidad?: string;

  @ApiPropertyOptional({
    description: 'Código parametrizable desde cat_estados_documentales',
    example: 'VIGENTE',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  estado?: string;

  @ApiPropertyOptional({ example: '2026-10-21' })
  @IsOptional()
  @IsDateString()
  fechaDocumento?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => parseBooleanInput(value))
  @IsBoolean()
  fechaNoIdentificada?: boolean;

  @ApiPropertyOptional({ example: 'Gerencia de Planificación y Proyectos' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  responsable?: string;

  @ApiPropertyOptional({ example: 'Juan Pérez – Ingeniero Civil' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  elaboro?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(({ value }) => parseStringArrayInput(value))
  @IsArray()
  @IsString({ each: true })
  reviso?: string[];

  @ApiPropertyOptional({ example: 'Gerente GPP' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  aprobo?: string;

  @ApiPropertyOptional({ example: 'Acta de aprobación N° 012/2026' })
  @IsOptional()
  @IsString()
  evidenciaAprobacion?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(({ value }) => parseStringArrayInput(value))
  @IsArray()
  @IsString({ each: true })
  palabrasClave?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @Transform(({ value }) => parseStringArrayInput(value))
  @IsArray()
  @IsString({ each: true })
  proyectosRelacionados?: string[];

  @ApiPropertyOptional({ example: 'EC-PRY-001-ET04-CIV-MEM-001-RV01.pdf' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El nombre de archivo no puede estar vacío.' })
  @MaxLength(255)
  nombreArchivo?: string;

  @ApiPropertyOptional({
    description: 'Metadatos dinámicos parametrizables del documento',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonObjectInput(value))
  @IsObject()
  metadatosExtra?: Record<string, unknown>;
}
