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
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { maximoSubidaMb } from '../../../common/uploads/archivo-subido';
import {
  CurrentUser,
  KeycloakJwtGuard,
  type AuthenticatedUser,
} from '../../auth';
import { SeguridadAdminGuard } from '../../seguridad';
import { ListCatalogoQueryDto } from '../dto/common.dto';
import {
  CreateFormatoArchivoDto,
  UpdateFormatoArchivoDto,
} from '../dto/formatos-archivo.dto';
import type { CatFormatoArchivo } from '../entities/cat-formato-archivo.entity';
import { FormatosArchivoService } from '../services/formatos-archivo.service';

@ApiTags('Catálogos, Retención y Plantillas')
@ApiBearerAuth()
@UseGuards(KeycloakJwtGuard)
@Controller('catalogos/formatos')
export class FormatosArchivoController {
  constructor(
    private readonly service: FormatosArchivoService,
    private readonly config: ConfigService,
  ) {}

  @Get('limite')
  @ApiOperation({ summary: 'Tamaño máximo por archivo subido, en MB' })
  limite(): { maximoMb: number } {
    return { maximoMb: maximoSubidaMb(this.config) };
  }

  @Get()
  @ApiOperation({ summary: 'Listar catálogo de formatos de archivo autorizados' })
  list(@Query() query: ListCatalogoQueryDto): Promise<CatFormatoArchivo[]> {
    return this.service.list(query.soloActivos ?? false);
  }

  @Post()
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Agregar formato de archivo autorizado' })
  create(
    @Body() dto: CreateFormatoArchivoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatFormatoArchivo> {
    return this.service.create(dto, user);
  }

  @Patch(':id')
  @UseGuards(SeguridadAdminGuard)
  @ApiOperation({ summary: 'Actualizar formato de archivo autorizado' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFormatoArchivoDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CatFormatoArchivo> {
    return this.service.update(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(SeguridadAdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar formato de archivo autorizado' })
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.service.delete(id, user);
  }
}
