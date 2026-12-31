import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protected } from '../../../common';
import { iaHabilitada } from '../../../config';

@ApiTags('IA local')
@Protected()
@Controller('ia/estado')
export class IaEstadoController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  @ApiOperation({ summary: 'Indicar si la IA local está activada' })
  estado(): { habilitada: boolean } {
    return { habilitada: iaHabilitada(this.config) };
  }
}
