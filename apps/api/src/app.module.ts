import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDatabaseConfig } from './config';
import { AlfrescoModule } from './integrations/alfresco/alfresco.module';
import { AuthModule } from './modules/auth';
import { DocumentosModule } from './modules/documentos/documentos.module';
import { ExpedientesModule } from './modules/expedientes/expedientes.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => buildDatabaseConfig(config),
    }),

    HealthModule,
    AuthModule,
    AlfrescoModule,
    ExpedientesModule,
    DocumentosModule,
  ],
})
export class AppModule {}
