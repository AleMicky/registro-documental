import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PalabraClaveEstado } from '../entities/cat-palabra-clave.entity';

export class CreatePalabraClaveDto {
  @ApiProperty({ example: 'KW-026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  codigo: string;

  @ApiProperty({ example: 'Vertedero de excedencias' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombreNormalizado: string;

  @ApiProperty({ example: 'Componentes técnicos' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  categoria: string;

  @ApiPropertyOptional({ type: [String], example: ['aliviadero', 'vertedero'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sinonimos?: string[];

  @ApiPropertyOptional({
    enum: PalabraClaveEstado,
    default: PalabraClaveEstado.ACTIVO,
  })
  @IsOptional()
  @IsEnum(PalabraClaveEstado)
  estado?: PalabraClaveEstado;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observaciones?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string | null;
}

export class UpdatePalabraClaveDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombreNormalizado?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  categoria?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sinonimos?: string[];

  @ApiPropertyOptional({ enum: PalabraClaveEstado })
  @IsOptional()
  @IsEnum(PalabraClaveEstado)
  estado?: PalabraClaveEstado;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observaciones?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
