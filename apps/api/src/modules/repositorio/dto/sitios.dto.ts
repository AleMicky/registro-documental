import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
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
