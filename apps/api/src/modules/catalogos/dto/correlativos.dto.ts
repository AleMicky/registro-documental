import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CorrelativoEntidad,
  CorrelativoReinicio,
} from '../entities/cat-correlativo-serie.entity';

export class PreviewCorrelativoQueryDto {
  @ApiPropertyOptional({
    enum: CorrelativoEntidad,
    default: CorrelativoEntidad.DOCUMENTO,
  })
  @IsOptional()
  @IsEnum(CorrelativoEntidad)
  entidad?: CorrelativoEntidad;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;
}

export class CreateCorrelativoSerieDto {
  @ApiProperty({ example: 'Resoluciones Institucionales' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la serie es obligatorio.' })
  @MaxLength(120)
  nombre: string;

  @ApiProperty({
    enum: CorrelativoEntidad,
    default: CorrelativoEntidad.DOCUMENTO,
  })
  @IsEnum(CorrelativoEntidad)
  entidad: CorrelativoEntidad;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  tipoDocumentalId?: string | null;

  @ApiProperty({ example: 'RES' })
  @IsString()
  @IsNotEmpty({ message: 'El prefijo es obligatorio.' })
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijo: string;

  @ApiProperty({ example: '{PREFIJO}-{ANIO}-{SEQ:4}' })
  @IsString()
  @IsNotEmpty({ message: 'El formato es obligatorio.' })
  @MaxLength(120)
  @Matches(/\{SEQ(?::[2-8])?\}/, {
    message:
      'El formato debe incluir el marcador de secuencia {SEQ} o {SEQ:4} (entre 2 y 8 dígitos).',
  })
  formato: string;

  @ApiPropertyOptional({
    enum: CorrelativoReinicio,
    default: CorrelativoReinicio.ANUAL,
  })
  @IsOptional()
  @IsEnum(CorrelativoReinicio)
  reinicio?: CorrelativoReinicio;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999999)
  numeroInicial?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  autoAsignar?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  permitirManual?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateCorrelativoSerieDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  tipoDocumentalId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Matches(/\{SEQ(?::[2-8])?\}/, {
    message:
      'El formato debe incluir el marcador de secuencia {SEQ} o {SEQ:4} (entre 2 y 8 dígitos).',
  })
  formato?: string;

  @ApiPropertyOptional({ enum: CorrelativoReinicio })
  @IsOptional()
  @IsEnum(CorrelativoReinicio)
  reinicio?: CorrelativoReinicio;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999999)
  numeroInicial?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoAsignar?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  permitirManual?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class AjustarContadorCorrelativoDto {
  @ApiProperty({
    description:
      'Último número emitido para el período (el próximo documento recibirá ultimoNumero + 1)',
    example: 145,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999999)
  ultimoNumero: number;

  @ApiPropertyOptional({
    description:
      'Año del período (solo para reinicio ANUAL; omitido usa el año actual)',
    example: 2026,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  periodo?: number;
}
