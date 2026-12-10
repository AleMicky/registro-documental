import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDatabaseConfig } from './config';
import { AlfrescoModule } from './integrations/alfresco';
import { AuthModule } from './modules/auth';
import { DocumentosModule } from './modules/documentos';
import { ExpedientesModule } from './modules/expedientes';
import { HealthModule } from './modules/health';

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
