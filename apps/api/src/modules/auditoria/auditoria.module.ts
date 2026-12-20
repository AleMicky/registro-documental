import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth';
import { SeguridadModule } from '../seguridad';
import { AuditoriaController } from './auditoria.controller';
import { AuditoriaService } from './auditoria.service';
import { AuditoriaLog } from './entities/auditoria-log.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([AuditoriaLog]),
    AuthModule,
    SeguridadModule,
  ],
  controllers: [AuditoriaController],
  providers: [AuditoriaService],
  exports: [AuditoriaService],
})
export class AuditoriaModule {}
