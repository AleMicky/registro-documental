import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../common';
import { CurrentUser, type AuthenticatedUser } from '../auth';
import {
  DashboardService,
  type DashboardResumenResponse,
} from './dashboard.service';

@ApiTags('Dashboard')
@Protected()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('resumen')
  @ApiOperation({
    summary:
      'Obtener métricas y actividad reciente del repositorio documental según permisos del usuario',
  })
  getResumen(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<DashboardResumenResponse> {
    return this.dashboardService.getResumen(user);
  }
}
