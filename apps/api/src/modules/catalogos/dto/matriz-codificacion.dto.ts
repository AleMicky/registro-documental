import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMatrizCodificacionDto {
  @ApiProperty({ example: 'ESPECIALIDAD' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  segmento: string;

  @ApiProperty({ example: 'CIV' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  codigo: string;

  @ApiProperty({ example: 'Ingeniería Civil' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  descripcion: string;

  @ApiProperty({ example: 'Código de 3 letras del catálogo cat_especialidades.' })
  @IsString()
  @IsNotEmpty()
  reglaAplicacion: string;

  @ApiProperty({ example: 'GPP' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  responsable: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  vigente?: boolean;

  @ApiPropertyOptional({ example: '2026-10-21' })
  @IsOptional()
  @IsDateString()
  fechaAprobacion?: string;
}

export class UpdateMatrizCodificacionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  reglaAplicacion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  responsable?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  vigente?: boolean;

  @ApiPropertyOptional({ example: '2026-10-21' })
  @IsOptional()
  @IsDateString()
  fechaAprobacion?: string;
}
