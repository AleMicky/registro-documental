import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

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
