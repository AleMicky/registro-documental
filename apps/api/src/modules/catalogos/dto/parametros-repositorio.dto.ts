import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpsertParametroRepositorioDto {
  @ApiProperty({ example: 'INSTITUCION_PREFIJO' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  clave: string;

  @ApiProperty({ example: 'EC' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  valor: string;

  @ApiPropertyOptional({ example: 'CODIFICACION' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  categoria?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
