import {
  FORMATOS_FECHA,
  type FormatoFecha,
} from '../entities/cat-esquema-codificacion.entity';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { SegmentoCodificacionTipo } from '../entities/cat-esquema-codificacion.entity';

export class SegmentoCodificacionDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orden: number;

  @ApiProperty({
    enum: ['PREFIJO_FIJO', 'METADATO', 'GESTION', 'CORRELATIVO', 'REVISION'],
  })
  @IsIn(['PREFIJO_FIJO', 'METADATO', 'GESTION', 'CORRELATIVO', 'REVISION'])
  tipo: SegmentoCodificacionTipo;

  @ApiProperty({ example: 'Proyecto' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  etiqueta: string;

  @ApiPropertyOptional({ example: 'EC' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  valorFijo?: string | null;

  @ApiPropertyOptional({ example: 'proyectoCodigo' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  campoClave?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  usarNombre?: boolean;

  @ApiPropertyOptional({ enum: FORMATOS_FECHA })
  @IsOptional()
  @IsIn(FORMATOS_FECHA)
  formatoFecha?: FormatoFecha | null;

  @ApiProperty({ default: false })
  @IsBoolean()
  usaEnCorrelativo: boolean;

  @ApiProperty({ default: true })
  @IsBoolean()
  obligatorio: boolean;
}

export class CreateEsquemaCodificacionDto {
  @ApiProperty({ example: 'CONTRATOS_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  codigo: string;

  @ApiProperty({ example: 'Codificación Contratos Legal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string | null;

  @ApiPropertyOptional({ example: '-', default: '-' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5)
  separador?: string;

  @ApiPropertyOptional({ example: 3, default: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(8)
  digitosCorrelativo?: number;

  @ApiPropertyOptional({ example: 'RV', default: 'RV' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  prefijoRevision?: string;

  @ApiPropertyOptional({ example: 2, default: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  digitosRevision?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  correlativoPorCarpeta?: boolean;

  @ApiPropertyOptional({
    description: 'Sitio Alfresco al que pertenece este esquema (null = global)',
    maxLength: 120,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string | null;

  @ApiProperty({ type: [SegmentoCodificacionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => SegmentoCodificacionDto)
  segmentos: SegmentoCodificacionDto[];
}

export class UpdateEsquemaCodificacionDto {
  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  codigo?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string | null;

  @ApiPropertyOptional({ example: '-' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5)
  separador?: string;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(8)
  digitosCorrelativo?: number;

  @ApiPropertyOptional({ example: 'RV' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  prefijoRevision?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(4)
  digitosRevision?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  correlativoPorCarpeta?: boolean;

  @ApiPropertyOptional({ type: [SegmentoCodificacionDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => SegmentoCodificacionDto)
  segmentos?: SegmentoCodificacionDto[];
}
