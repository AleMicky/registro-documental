import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDatabaseConfig } from './config';
import { AlfrescoModule } from './integrations/alfresco';
import { KeycloakAdminModule } from './integrations/keycloak';
import { AuthModule } from './modules/auth';
import { DocumentosModule } from './modules/documentos';
import { ExpedientesModule } from './modules/expedientes';
import { HealthModule } from './modules/health';
import { SeguridadModule } from './modules/seguridad';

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
    KeycloakAdminModule,
    ExpedientesModule,
    DocumentosModule,
    SeguridadModule,
  ],
})
export class AppModule {}
