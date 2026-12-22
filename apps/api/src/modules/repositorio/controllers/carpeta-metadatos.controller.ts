import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  UpdateCarpetaAlfrescoMetadatosDto,
  UpsertCarpetaMetadatosConfigDto,
} from '../dto/carpeta-metadatos.dto';
import { CarpetaMetadatosService } from '../services/carpeta-metadatos.service';
import type {
  CarpetaAlfrescoMetadatos,
  CarpetaMetadatosConfigItem,
  CarpetaMetadatosDetalle,
} from '../types/carpeta-metadatos.types';

@ApiTags('Repositorio (Metadatos por Carpeta)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('repositorio/carpetas')
export class CarpetaMetadatosController {
  constructor(
    private readonly carpetaMetadatosService: CarpetaMetadatosService,
  ) {}

  @Get(':nodeId/metadatos')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Obtener propiedades de Alfresco y configuración de metadatos por defecto de una carpeta',
  })
  getDetalle(@Param('nodeId') nodeId: string): Promise<CarpetaMetadatosDetalle> {
    return this.carpetaMetadatosService.getDetalle(nodeId);
  }

  @Get(':nodeId/metadatos/efectiva')
  @ApiOperation({
    summary:
      'Obtener configuración efectiva de metadatos por defecto (propia o heredada) para documentos en una carpeta',
  })
  getEffectiveConfig(
    @Param('nodeId') nodeId: string,
  ): Promise<CarpetaMetadatosConfigItem | null> {
    return this.carpetaMetadatosService.getEffectiveConfig(nodeId);
  }

  @Put(':nodeId/metadatos/alfresco')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Actualizar propiedades (cm:* / ende:*) y aspectos directamente sobre la carpeta en Alfresco',
  })
  updateAlfrescoMetadatos(
    @Param('nodeId') nodeId: string,
    @Body() dto: UpdateCarpetaAlfrescoMetadatosDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CarpetaAlfrescoMetadatos> {
    return this.carpetaMetadatosService.updateAlfrescoMetadatos(
      nodeId,
      dto,
      user,
    );
  }

  @Put(':nodeId/metadatos/config')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({
    summary:
      'Guardar valores por defecto y campos obligatorios para documentos de una carpeta',
  })
  upsertConfig(
    @Param('nodeId') nodeId: string,
    @Body() dto: UpsertCarpetaMetadatosConfigDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CarpetaMetadatosConfigItem> {
    return this.carpetaMetadatosService.upsertConfig(nodeId, dto, user);
  }

  @Delete(':nodeId/metadatos/config')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Eliminar la configuración propia de metadatos de una carpeta (vuelve a heredar del padre si aplica)',
  })
  deleteConfig(
    @Param('nodeId') nodeId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.carpetaMetadatosService.deleteConfig(nodeId, user);
  }
}
