import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDatabaseConfig } from './config';
import { AlfrescoModule } from './integrations/alfresco';
import { KeycloakAdminModule } from './integrations/keycloak';
import { AuditoriaModule } from './modules/auditoria';
import { AuthModule } from './modules/auth';
import { CatalogosModule } from './modules/catalogos';
import { DashboardModule } from './modules/dashboard';
import { DocumentosModule } from './modules/documentos';
import { ExpedientesModule } from './modules/expedientes';
import { HealthModule } from './modules/health';
import { RepositorioModule } from './modules/repositorio';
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
    RepositorioModule,
    CatalogosModule,
    AuditoriaModule,
    DashboardModule,
  ],
})
export class AppModule {}
