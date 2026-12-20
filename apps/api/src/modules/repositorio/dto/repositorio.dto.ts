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
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type {
  AlfrescoSiteRole,
  AlfrescoSiteVisibility,
} from '../../../integrations/alfresco';

const SITE_VISIBILITIES: AlfrescoSiteVisibility[] = [
  'PUBLIC',
  'MODERATED',
  'PRIVATE',
];

const SITE_ROLES: AlfrescoSiteRole[] = [
  'SiteManager',
  'SiteCollaborator',
  'SiteContributor',
  'SiteConsumer',
];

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

export class ListSitiosQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar sitios por título o ID' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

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

export class CreateSitioDto {
  @ApiPropertyOptional({
    description:
      'Identificador corto inmutable (slug) del sitio. Si se omite se genera desde el título.',
    example: 'gerencia-legal',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  @Matches(/^[a-zA-Z0-9-]+$/, {
    message: 'El ID del sitio solo puede contener letras, números y guiones.',
  })
  id?: string;

  @ApiProperty({ example: 'Gerencia Legal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @ApiPropertyOptional({
    example: 'Espacio documental oficial de la Gerencia Legal',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ enum: SITE_VISIBILITIES, default: 'PRIVATE' })
  @IsIn(SITE_VISIBILITIES)
  visibility: AlfrescoSiteVisibility;
}

export class UpdateSitioDto {
  @ApiPropertyOptional({ example: 'Gerencia Legal y Normativa' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ enum: SITE_VISIBILITIES })
  @IsOptional()
  @IsIn(SITE_VISIBILITIES)
  visibility?: AlfrescoSiteVisibility;
}

export class AddSiteGroupMemberDto {
  @ApiProperty({ example: 'GROUP_GERENCIA_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  groupId: string;

  @ApiProperty({ enum: SITE_ROLES, example: 'SiteCollaborator' })
  @IsIn(SITE_ROLES)
  role: AlfrescoSiteRole;
}

export class AddSitePersonMemberDto {
  @ApiProperty({ example: 'juan.perez' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  username: string;

  @ApiProperty({ enum: SITE_ROLES, example: 'SiteCollaborator' })
  @IsIn(SITE_ROLES)
  role: AlfrescoSiteRole;
}

export class UpdateSiteMemberRoleDto {
  @ApiProperty({ enum: SITE_ROLES, example: 'SiteConsumer' })
  @IsIn(SITE_ROLES)
  role: AlfrescoSiteRole;
}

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
}

export class UpdateRepoFolderDto {
  @ApiPropertyOptional({ example: 'Contratos Vigentes 2026' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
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

export class ListPapeleraQueryDto {
  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skipCount?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  maxItems?: number;
}
