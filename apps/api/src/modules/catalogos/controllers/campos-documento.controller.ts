import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import type { CmmSyncResult } from '../../../integrations/alfresco';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  CreateCampoDocumentoDto,
  ListCamposDocumentoQueryDto,
  UpdateCampoDocumentoDto,
} from '../dto/campos-documento.dto';
import type { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CamposDocumentoService } from '../services/campos-documento.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/campos-documento')
export class CamposDocumentoController {
  constructor(private readonly service: CamposDocumentoService) {}

  @Get()
  @ApiOperation({
    summary:
      'Listar catálogo parametrizable de campos de metadatos (DOCUMENTO / CARPETA) y su mapeo en Alfresco',
  })
  list(
    @Query() query: ListCamposDocumentoQueryDto,
  ): Promise<CatCampoDocumento[]> {
    return this.service.list(
      query.soloActivos ?? false,
      query.ambito,
      query.siteId,
    );
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary: 'Crear un nuevo campo de metadatos parametrizable',
  })
  create(
    @Body() dto: CreateCampoDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatCampoDocumento> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar configuración de un campo de metadatos' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCampoDocumentoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatCampoDocumento> {
    return this.service.update(id, dto, user);
  }

  @Post(':id/sync-alfresco')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Sincronizar el campo de metadatos con el Custom Model (CMM) de Alfresco',
  })
  syncToAlfresco(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CmmSyncResult> {
    return this.service.syncToAlfresco(id, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Eliminar un campo de metadatos dinámico (no de sistema)',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.remove(id, user);
  }
}
