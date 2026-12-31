import { resolve } from 'node:path';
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
import { IaModule } from './modules/ia';
import { RepositorioModule } from './modules/repositorio';
import { SeguridadModule } from './modules/seguridad';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        resolve(__dirname, '..', '..', '..', '.env.local'),
        resolve(__dirname, '..', '..', '..', '.env'),
        resolve(process.cwd(), '.env.local'),
        resolve(process.cwd(), '.env'),
      ],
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
    IaModule,
  ],
})
export class AppModule {}
