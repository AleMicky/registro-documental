import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AlfrescoSharedLink,
  AlfrescoSharedLinkList,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  CreateEnlaceCompartidoDto,
  ListEnlacesCompartidosQueryDto,
} from '../dto/enlaces-compartidos.dto';
import { EnlacesCompartidosService } from '../services/enlaces-compartidos.service';

@ApiTags('Repositorio (Enlaces Compartidos)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/enlaces-compartidos')
export class EnlacesCompartidosController {
  constructor(private readonly service: EnlacesCompartidosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar enlaces compartidos activos en Alfresco' })
  listSharedLinks(
    @Query() query: ListEnlacesCompartidosQueryDto,
  ): Promise<AlfrescoSharedLinkList> {
    return this.service.listSharedLinks(query);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un enlace compartido para un documento' })
  createSharedLink(
    @Body() dto: CreateEnlaceCompartidoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoSharedLink> {
    return this.service.createSharedLink(dto, user.username);
  }

  @Delete(':sharedId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revocar un enlace compartido en Alfresco' })
  deleteSharedLink(
    @Param('sharedId') sharedId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.deleteSharedLink(sharedId, user.username);
  }
}
