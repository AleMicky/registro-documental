import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { DisposicionFinal } from '../entities/cat-tipo-documental.entity';

export class CreateTipoDocumentalDto {
  @ApiProperty({ example: 'CONTRATO' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message:
      'El código solo puede contener letras, números, guiones y guiones bajos.',
  })
  codigo: string;

  @ApiProperty({ example: 'Contrato' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre: string;

  @ApiPropertyOptional({ example: 'CON' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]*$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijoCodigo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({
    description: 'Otros nombres, separados por comas',
    example: 'minuta, acta de reunión',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sinonimos?: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  plazoRetencionAnios?: number | null;

  @ApiPropertyOptional({ enum: DisposicionFinal })
  @IsOptional()
  @IsEnum(DisposicionFinal)
  disposicionFinal?: DisposicionFinal | null;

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

export class UpdateTipoDocumentalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]*$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijoCodigo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({
    description: 'Otros nombres, separados por comas',
    example: 'minuta, acta de reunión',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sinonimos?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  plazoRetencionAnios?: number | null;

  @ApiPropertyOptional({ enum: DisposicionFinal })
  @IsOptional()
  @IsEnum(DisposicionFinal)
  disposicionFinal?: DisposicionFinal | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
