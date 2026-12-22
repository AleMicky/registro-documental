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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AlfrescoCmmModel,
  AlfrescoCmmModelDetail,
  AlfrescoDictionaryClass,
} from '../../../integrations/alfresco';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import {
  CreateCmmModelDto,
  UpdateCmmModelStatusDto,
} from '../dto/modelos-cmm.dto';
import { ModelosCmmService } from '../services/modelos-cmm.service';

@ApiTags('Repositorio (Modelos CMM y Diccionario)')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard, SeguridadAdminGuard)
@Controller('repositorio')
export class ModelosCmmController {
  constructor(private readonly service: ModelosCmmService) {}

  @Get('modelos-cmm')
  @ApiOperation({ summary: 'Listar modelos personalizados CMM de Alfresco' })
  listModels(): Promise<AlfrescoCmmModel[]> {
    return this.service.listModels();
  }

  @Get('modelos-cmm/:modelName')
  @ApiOperation({
    summary: 'Obtener detalle de un modelo CMM con sus tipos, aspectos y propiedades',
  })
  getModelDetail(
    @Param('modelName') modelName: string,
  ): Promise<AlfrescoCmmModelDetail> {
    return this.service.getModelDetail(modelName);
  }

  @Post('modelos-cmm')
  @ApiOperation({ summary: 'Crear un nuevo modelo personalizado CMM en estado DRAFT' })
  createModel(
    @Body() dto: CreateCmmModelDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoCmmModel> {
    return this.service.createModel(dto, user.username);
  }

  @Patch('modelos-cmm/:modelName/estado')
  @ApiOperation({ summary: 'Activar o desactivar (DRAFT) un modelo CMM' })
  updateModelStatus(
    @Param('modelName') modelName: string,
    @Body() dto: UpdateCmmModelStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AlfrescoCmmModel> {
    return this.service.updateModelStatus(modelName, dto, user.username);
  }

  @Delete('modelos-cmm/:modelName')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar un modelo CMM en estado DRAFT' })
  deleteModel(
    @Param('modelName') modelName: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.deleteModel(modelName, user.username);
  }

  @Get('diccionario/tipos')
  @ApiOperation({ summary: 'Listar tipos activos del diccionario de Alfresco' })
  listDictionaryTypes(): Promise<AlfrescoDictionaryClass[]> {
    return this.service.listDictionaryTypes();
  }

  @Get('diccionario/aspectos')
  @ApiOperation({ summary: 'Listar aspectos activos del diccionario de Alfresco' })
  listDictionaryAspects(): Promise<AlfrescoDictionaryClass[]> {
    return this.service.listDictionaryAspects();
  }
}
