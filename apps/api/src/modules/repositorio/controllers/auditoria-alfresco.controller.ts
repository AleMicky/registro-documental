import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AlfrescoAuditApp,
  AlfrescoAuditEntryList,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  ListAuditEntriesQueryDto,
  UpdateAuditAppDto,
} from '../dto/auditoria-alfresco.dto';
import { AuditoriaAlfrescoService } from '../services/auditoria-alfresco.service';

@ApiTags('Repositorio (Auditoría Nativa Alfresco)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio/auditoria-alfresco')
export class AuditoriaAlfrescoController {
  constructor(private readonly service: AuditoriaAlfrescoService) {}

  @Get('aplicaciones')
  @ApiOperation({ summary: 'Listar aplicaciones de auditoría nativa en Alfresco' })
  listApplications(): Promise<AlfrescoAuditApp[]> {
    return this.service.listApplications();
  }

  @Patch('aplicaciones/:appId')
  @ApiOperation({ summary: 'Habilitar o deshabilitar una aplicación de auditoría' })
  updateApplication(
    @Param('appId') appId: string,
    @Body() dto: UpdateAuditAppDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoAuditApp> {
    return this.service.updateApplication(appId, dto, user.username);
  }

  @Get('aplicaciones/:appId/entradas')
  @ApiOperation({ summary: 'Consultar entradas de auditoría nativa de Alfresco' })
  listEntries(
    @Param('appId') appId: string,
    @Query() query: ListAuditEntriesQueryDto,
  ): Promise<AlfrescoAuditEntryList> {
    return this.service.listEntries(appId, query);
  }
}
