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
}

export class CreateCampoDocumentoDto {
  @ApiProperty({ example: 'codigoContrato' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  clave: string;

  @ApiProperty({ example: 'Código de contrato' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  etiqueta: string;

  @ApiProperty({ example: 'ende:codigoContrato' })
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
    enum: ['TEXTO', 'TEXTAREA', 'FECHA', 'LISTA', 'SELECT_CATALOGO'],
    default: 'TEXTO',
  })
  @IsOptional()
  @IsIn(['TEXTO', 'TEXTAREA', 'FECHA', 'LISTA', 'SELECT_CATALOGO'])
  tipoControl?: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  catalogoFuente?: string | null;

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

  @ApiPropertyOptional({
    enum: ['TEXTO', 'TEXTAREA', 'FECHA', 'LISTA', 'SELECT_CATALOGO'],
  })
  @IsOptional()
  @IsIn(['TEXTO', 'TEXTAREA', 'FECHA', 'LISTA', 'SELECT_CATALOGO'])
  tipoControl?: string;

  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  catalogoFuente?: string | null;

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
