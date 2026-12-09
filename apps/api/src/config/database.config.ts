import type { ConfigService } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';

export function buildDatabaseConfig(
  config: ConfigService,
): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    host: config.get<string>('DATABASE_HOST', 'localhost'),
    port: config.get<number>('DATABASE_PORT', 5434),
    username: config.get<string>('DATABASE_USER', 'registro_app'),
    password: config.get<string>('DATABASE_PASSWORD', 'registro_dev_2026'),
    database: config.get<string>('DATABASE_NAME', 'registro_documental'),
    autoLoadEntities: true,
    // Solo para desarrollo local.
    synchronize: false,
    logging: config.get<string>('NODE_ENV') === 'development',
  };
}
