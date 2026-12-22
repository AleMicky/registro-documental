import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  IsUUID,
  MaxLength,
} from 'class-validator';
import { DocumentoConfidencialidad } from '../entities/documento.entity';
import {
  parseBooleanInput,
  parseJsonObjectInput,
  parseStringArrayInput,
} from '../utils/metadatos-transform.util';

export class CreateDocumentoDto {
  @ApiPropertyOptional({
    description: 'UUID del proyecto/expediente al que pertenece el documento',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de expediente debe ser un UUID válido.' })
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'EC-PRY-001-ET04-CIV-MEM-001-RV00' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo?: string;

  @ApiPropertyOptional({ example: 'RV00' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  revision?: string;

  @ApiPropertyOptional({ example: 'DOC-HIST-2019-014' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  codigoOrigen?: string;

  @ApiProperty({ example: 'Memoria de cálculo estructural casa de máquinas' })
  @IsString()
  @IsNotEmpty({ message: 'El título del documento es obligatorio.' })
  @MaxLength(255)
  titulo: string;

  @ApiPropertyOptional({ example: 'Documento técnico del diseño final.' })
  @IsOptional()
  @IsString()
  descripcion?: string;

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

  @ApiPropertyOptional({ example: '2026-10-21' })
  @IsOptional()
  @IsDateString()
  fechaDocumento?: string;

  @ApiPropertyOptional({ default: false })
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

  @ApiPropertyOptional({ type: [String], example: ['María López'] })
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

  @ApiPropertyOptional({
    type: [String],
    example: ['Tubería de presión', 'Caudal', 'Central Corani'],
  })
  @IsOptional()
  @Transform(({ value }) => parseStringArrayInput(value))
  @IsArray()
  @IsString({ each: true })
  palabrasClave?: string[];

  @ApiPropertyOptional({ type: [String], example: ['PRY-002'] })
  @IsOptional()
  @Transform(({ value }) => parseStringArrayInput(value))
  @IsArray()
  @IsString({ each: true })
  proyectosRelacionados?: string[];

  @ApiPropertyOptional({
    description: 'Nombre personalizado para almacenar el archivo en Alfresco',
    example: 'EC-PRY-001-ET04-CIV-MEM-001-RV00.pdf',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombreArchivo?: string;

  @ApiPropertyOptional({
    description:
      'Código de proyecto (ej. PRY-001) para reservar codificación institucional cuando se sube directo a una carpeta',
    example: 'PRY-001',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  proyectoCodigo?: string;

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
    example: 'Documentos/2026/Memorias',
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
      'Valores de campos dinámicos creados en cat_campos_documento (JSON)',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @Transform(({ value }) => parseJsonObjectInput(value))
  @IsObject()
  metadatosExtra?: Record<string, unknown>;
}
