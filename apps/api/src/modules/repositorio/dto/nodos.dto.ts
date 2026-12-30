import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const NODE_PERMISSION_ROLES = [
  'Coordinator',
  'Collaborator',
  'Contributor',
  'Editor',
  'Consumer',
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
  'SiteConsumer',
];

export class ListRepoChildrenQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  onlyFolders?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skipCount?: number;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  maxItems?: number;
}

export class CreateRepoFolderDto {
  @ApiProperty({ description: 'ID del nodo padre o "root"' })
  @IsString()
  @IsNotEmpty()
  parentId: string;

  @ApiProperty({ example: 'Contratos 2026' })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'El nombre de la carpeta es obligatorio.' })
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiProperty({ example: 'Contratos firmados durante la gestión 2026' })
  @IsString()
  @Matches(/\S/, { message: 'La descripción de la carpeta es obligatoria.' })
  @MaxLength(500)
  description: string;
}

export class UpdateRepoFolderDto {
  @ApiPropertyOptional({ example: 'Contratos Vigentes 2026' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'El nombre de la carpeta es obligatorio.' })
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'La descripción de la carpeta es obligatoria.' })
  @MaxLength(500)
  description?: string;
}

export class NodePermissionEntryDto {
  @ApiProperty({ example: 'GROUP_GERENCIA_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  authorityId: string;

  @ApiProperty({ enum: NODE_PERMISSION_ROLES, example: 'Collaborator' })
  @IsIn(NODE_PERMISSION_ROLES)
  name: string;

  @ApiProperty({ enum: ['ALLOWED', 'DENIED'], default: 'ALLOWED' })
  @IsIn(['ALLOWED', 'DENIED'])
  accessStatus: 'ALLOWED' | 'DENIED';
}

export class UpdateNodePermissionsDto {
  @ApiPropertyOptional({
    description:
      'Define si la carpeta hereda permisos de su carpeta padre (false = romper herencia)',
  })
  @IsOptional()
  @IsBoolean()
  isInheritanceEnabled?: boolean;

  @ApiPropertyOptional({
    type: [NodePermissionEntryDto],
    description:
      'Lista completa de permisos locales del nodo (reemplaza los permisos locales previos)',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodePermissionEntryDto)
  locallySet?: NodePermissionEntryDto[];
}
