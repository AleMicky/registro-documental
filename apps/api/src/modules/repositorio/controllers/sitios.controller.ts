import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { DeletePermanentQueryDto } from '../../../common';
import type {
  AlfrescoSite,
  AlfrescoSiteGroupMember,
  AlfrescoSiteList,
  AlfrescoSitePersonMember,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  AddSiteGroupMemberDto,
  AddSitePersonMemberDto,
  CreateSitioDto,
  ListSitiosQueryDto,
  UpdateSiteMemberRoleDto,
  UpdateSitioDto,
} from '../dto/sitios.dto';
import { SitiosService } from '../services/sitios.service';
import type { RepositorioSitioDetalle } from '../types/repositorio.types';

@ApiTags('Repositorio (Administración Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/sitios')
export class SitiosController {
  constructor(private readonly sitiosService: SitiosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los sitios del repositorio Alfresco' })
  listSitios(@Query() query: ListSitiosQueryDto): Promise<AlfrescoSiteList> {
    return this.sitiosService.listSitios(query);
  }

  @Get(':siteId')
  @ApiParam({ name: 'siteId', description: 'Identificador corto del sitio' })
  @ApiOperation({
    summary: 'Obtener detalle de un sitio con sus grupos y usuarios miembros',
  })
  getSitioDetalle(
    @Param('siteId') siteId: string,
  ): Promise<RepositorioSitioDetalle> {
    return this.sitiosService.getSitioDetalle(siteId);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo sitio en Alfresco' })
  createSitio(
    @Body() dto: CreateSitioDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoSite> {
    return this.sitiosService.createSitio(dto, user.username);
  }

  @Patch(':siteId')
  @ApiOperation({
    summary: 'Actualizar título, descripción o visibilidad del sitio',
  })
  updateSitio(
    @Param('siteId') siteId: string,
    @Body() dto: UpdateSitioDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoSite> {
    return this.sitiosService.updateSitio(siteId, dto, user.username);
  }

  @Delete(':siteId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un sitio en Alfresco' })
  deleteSitio(
    @Param('siteId') siteId: string,
    @Query() query: DeletePermanentQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.sitiosService.deleteSitio(
      siteId,
      query.permanent ?? false,
      user.username,
    );
  }

  @Post(':siteId/grupos')
  @ApiOperation({ summary: 'Agregar un grupo a un sitio con un rol' })
  addSiteGroupMember(
    @Param('siteId') siteId: string,
    @Body() dto: AddSiteGroupMemberDto,
  ): Promise<AlfrescoSiteGroupMember> {
    return this.sitiosService.addSiteGroupMember(siteId, dto);
  }

  @Patch(':siteId/grupos/:groupId')
  @ApiOperation({ summary: 'Cambiar el rol de un grupo dentro de un sitio' })
  updateSiteGroupMemberRole(
    @Param('siteId') siteId: string,
    @Param('groupId') groupId: string,
    @Body() dto: UpdateSiteMemberRoleDto,
  ): Promise<AlfrescoSiteGroupMember> {
    return this.sitiosService.updateSiteGroupMemberRole(siteId, groupId, dto);
  }

  @Delete(':siteId/grupos/:groupId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un grupo de un sitio' })
  removeSiteGroupMember(
    @Param('siteId') siteId: string,
    @Param('groupId') groupId: string,
  ): Promise<void> {
    return this.sitiosService.removeSiteGroupMember(siteId, groupId);
  }

  @Post(':siteId/usuarios')
  @ApiOperation({ summary: 'Agregar un usuario a un sitio con un rol' })
  addSitePersonMember(
    @Param('siteId') siteId: string,
    @Body() dto: AddSitePersonMemberDto,
  ): Promise<AlfrescoSitePersonMember> {
    return this.sitiosService.addSitePersonMember(siteId, dto);
  }

  @Patch(':siteId/usuarios/:username')
  @ApiOperation({ summary: 'Cambiar el rol de un usuario dentro de un sitio' })
  updateSitePersonMemberRole(
    @Param('siteId') siteId: string,
    @Param('username') username: string,
    @Body() dto: UpdateSiteMemberRoleDto,
  ): Promise<AlfrescoSitePersonMember> {
    return this.sitiosService.updateSitePersonMemberRole(siteId, username, dto);
  }

  @Delete(':siteId/usuarios/:username')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar un usuario de un sitio' })
  removeSitePersonMember(
    @Param('siteId') siteId: string,
    @Param('username') username: string,
  ): Promise<void> {
    return this.sitiosService.removeSitePersonMember(siteId, username);
  }
}
