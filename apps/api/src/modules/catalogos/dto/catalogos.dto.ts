import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DisposicionFinal } from '../entities/cat-tipo-documental.entity';

export class ListCatalogoQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloActivos?: boolean;
}

export class CreateAreaDto {
  @ApiProperty({ example: 'GER_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El código solo puede contener letras, números, guiones y guiones bajos.',
  })
  codigo: string;

  @ApiProperty({ example: 'Gerencia Legal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional({ example: 'GLEG' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  sigla?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;
}

export class UpdateAreaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  sigla?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;
}

export class CreateTipoDocumentalDto {
  @ApiProperty({ example: 'CONTRATO' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El código solo puede contener letras, números, guiones y guiones bajos.',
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

export class PlantillaPermissionDto {
  @ApiProperty({ example: 'GROUP_GERENCIA_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  authorityId: string;

  @ApiProperty({ example: 'Collaborator' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ enum: ['ALLOWED', 'DENIED'] })
  @IsIn(['ALLOWED', 'DENIED'])
  accessStatus: 'ALLOWED' | 'DENIED';
}

export class PlantillaCarpetaNodoDto {
  @ApiProperty({ example: '01_Antecedentes' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  breakInheritance?: boolean;

  @ApiPropertyOptional({ type: [PlantillaPermissionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaPermissionDto)
  permissions?: PlantillaPermissionDto[];

  @ApiPropertyOptional({ type: () => [PlantillaCarpetaNodoDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaCarpetaNodoDto)
  children?: PlantillaCarpetaNodoDto[];
}

export class CreatePlantillaDto {
  @ApiProperty({ example: 'Expediente Estándar' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiProperty({ type: [PlantillaCarpetaNodoDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaCarpetaNodoDto)
  estructura: PlantillaCarpetaNodoDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdatePlantillaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({ type: [PlantillaCarpetaNodoDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaCarpetaNodoDto)
  estructura?: PlantillaCarpetaNodoDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class ApplyPlantillaDto {
  @ApiProperty({
    description: 'ID de la carpeta o biblioteca destino en Alfresco',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  targetFolderId: string;
}
