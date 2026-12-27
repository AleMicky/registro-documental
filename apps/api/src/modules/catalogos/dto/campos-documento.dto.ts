import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export const TIPOS_CONTROL_CAMPO = [
  'TEXTO',
  'TEXTAREA',
  'NUMERO',
  'FECHA',
  'BOOLEANO',
  'SELECCION',
  'SELECCION_MULTIPLE',
  'LISTA',
  'SELECT_CATALOGO',
] as const;

export class ListCamposDocumentoQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloActivos?: boolean;

  @ApiPropertyOptional({ enum: ['DOCUMENTO', 'CARPETA'] })
  @IsOptional()
  @IsIn(['DOCUMENTO', 'CARPETA'])
  ambito?: 'DOCUMENTO' | 'CARPETA';

  @ApiPropertyOptional({ description: 'Sitio Alfresco dueño del campo' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string;
}

export class CreateCampoDocumentoDto {
  @ApiPropertyOptional({ description: 'Sitio Alfresco dueño del campo' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string;

  @ApiProperty({ example: 'prioridadDocumento' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  clave: string;

  @ApiProperty({ example: 'Prioridad' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  etiqueta: string;

  @ApiProperty({ example: 'endedin:prioridadDocumento' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  alfrescoPropiedad: string;

  @ApiPropertyOptional({
    enum: ['DOCUMENTO', 'CARPETA'],
    default: 'DOCUMENTO',
  })
  @IsOptional()
  @IsIn(['DOCUMENTO', 'CARPETA'])
  ambito?: 'DOCUMENTO' | 'CARPETA';

  @ApiPropertyOptional({
    enum: TIPOS_CONTROL_CAMPO,
    default: 'TEXTO',
  })
  @IsOptional()
  @IsIn(TIPOS_CONTROL_CAMPO)
  tipoControl?: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  catalogoFuente?: string | null;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  placeholder?: string | null;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string | null;

  @ApiPropertyOptional({ maxLength: 40, default: 'METADATOS' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  grupo?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  visiblePorDefecto?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  obligatorioPorDefecto?: boolean;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;
}

export class UpdateCampoDocumentoDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  etiqueta?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  alfrescoPropiedad?: string;

  @ApiPropertyOptional({ enum: ['DOCUMENTO', 'CARPETA'] })
  @IsOptional()
  @IsIn(['DOCUMENTO', 'CARPETA'])
  ambito?: 'DOCUMENTO' | 'CARPETA';

  @ApiPropertyOptional({ enum: TIPOS_CONTROL_CAMPO })
  @IsOptional()
  @IsIn(TIPOS_CONTROL_CAMPO)
  tipoControl?: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  catalogoFuente?: string | null;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  placeholder?: string | null;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string | null;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  grupo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  visiblePorDefecto?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  obligatorioPorDefecto?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
