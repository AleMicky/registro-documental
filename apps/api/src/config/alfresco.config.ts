import type { ConfigService } from '@nestjs/config';

export interface AlfrescoConfig {
  baseUrl: string;
  username: string;
  password: string;
  rootNodeId: string;
  timeoutMs: number;
}

export function buildAlfrescoConfig(config: ConfigService): AlfrescoConfig {
  const baseUrl = config
    .get<string>('ALFRESCO_URL', 'http://localhost:8080')
    .replace(/\/+$/, '');

  const rawTimeout = Number(config.get<string>('ALFRESCO_TIMEOUT_MS', '30000'));
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : 30000;

  return {
    baseUrl,
    username: config.get<string>('ALFRESCO_USERNAME', 'admin'),
    password: config.get<string>('ALFRESCO_PASSWORD', 'admin'),
    rootNodeId: config.get<string>('ALFRESCO_ROOT_NODE_ID', '-root-'),
    timeoutMs,
  };
}
