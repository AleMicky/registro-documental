import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildAlfrescoConfig, type AlfrescoConfig } from '../../config';

export interface EnsureCmmPropertyParams {
  modelName: string;
  namespaceUri: string;
  prefix: string;
  aspectName: string;
  propertyName: string;
  title: string;
  tipoControl: string;
}

export interface CmmSyncResult {
  synced: boolean;
  message: string;
}

function mapTipoControlToAlfrescoType(tipoControl: string): {
  dataType: string;
  multiValued: boolean;
} {
  switch (tipoControl.toUpperCase()) {
    case 'NUMERO':
      return { dataType: 'd:double', multiValued: false };
    case 'FECHA':
      return { dataType: 'd:date', multiValued: false };
    case 'BOOLEANO':
      return { dataType: 'd:boolean', multiValued: false };
    case 'LISTA':
    case 'SELECCION_MULTIPLE':
      return { dataType: 'd:text', multiValued: true };
    default:
      return { dataType: 'd:text', multiValued: false };
  }
}

function stripPrefix(name: string): string {
  const idx = name.indexOf(':');
  return idx >= 0 ? name.slice(idx + 1) : name;
}

@Injectable()
export class AlfrescoCmmService {
  private readonly logger = new Logger(AlfrescoCmmService.name);
  private readonly config: AlfrescoConfig;
  private readonly cmmBaseUrl: string;
  private readonly authHeader: string;

  constructor(private readonly configService: ConfigService) {
    this.config = buildAlfrescoConfig(this.configService);
    this.cmmBaseUrl = `${this.config.baseUrl}/alfresco/api/-default-/private/alfresco/versions/1/cmm`;
    const credentials = Buffer.from(
      `${this.config.username}:${this.config.password}`,
      'utf-8',
    ).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  async ensurePropertyInCustomModel(
    params: EnsureCmmPropertyParams,
  ): Promise<CmmSyncResult> {
    const modelName = params.modelName.trim();
    const aspectShort = stripPrefix(params.aspectName.trim());
    const propShort = stripPrefix(params.propertyName.trim());
    const { dataType, multiValued } = mapTipoControlToAlfrescoType(
      params.tipoControl,
    );

    try {
      await this.ensureModelExists(
        modelName,
        params.namespaceUri,
        params.prefix,
      );
      await this.ensureAspectExists(modelName, aspectShort);
      await this.ensurePropertyExists(modelName, aspectShort, {
        name: propShort,
        title: params.title,
        dataType,
        multiValued,
      });
      await this.ensureModelActive(modelName);

      return {
        synced: true,
        message: `Propiedad "${params.prefix}:${propShort}" sincronizada en el modelo "${modelName}" de Alfresco.`,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `No se pudo sincronizar propiedad CMM ${params.propertyName} en Alfresco: ${msg}`,
      );
      return {
        synced: false,
        message: `No se pudo sincronizar automáticamente con Alfresco CMM: ${msg}`,
      };
    }
  }

  private async ensureModelExists(
    modelName: string,
    namespaceUri: string,
    prefix: string,
  ): Promise<void> {
    const check = await this.cmmRequest(
      `/${encodeURIComponent(modelName)}`,
      'GET',
    );
    if (check.ok) return;
    if (check.status !== 404) {
      throw new Error(`HTTP ${check.status} al consultar modelo ${modelName}`);
    }

    const create = await this.cmmRequest('', 'POST', {
      name: modelName,
      description: 'Modelo dinámico de metadatos parametrizables ENDE',
      namespaceUri,
      namespacePrefix: prefix,
      status: 'DRAFT',
    });
    if (!create.ok && create.status !== 409) {
      throw new Error(`HTTP ${create.status} al crear modelo ${modelName}`);
    }
  }

  private async ensureAspectExists(
    modelName: string,
    aspectShortName: string,
  ): Promise<void> {
    const check = await this.cmmRequest(
      `/${encodeURIComponent(modelName)}/aspects/${encodeURIComponent(aspectShortName)}`,
      'GET',
    );
    if (check.ok) return;
    if (check.status !== 404) {
      throw new Error(
        `HTTP ${check.status} al consultar aspecto ${aspectShortName}`,
      );
    }

    const create = await this.cmmRequest(
      `/${encodeURIComponent(modelName)}/aspects`,
      'POST',
      {
        name: aspectShortName,
        title: aspectShortName,
      },
    );
    if (!create.ok && create.status !== 409) {
      throw new Error(
        `HTTP ${create.status} al crear aspecto ${aspectShortName}`,
      );
    }
  }

  private async ensurePropertyExists(
    modelName: string,
    aspectShortName: string,
    prop: {
      name: string;
      title: string;
      dataType: string;
      multiValued: boolean;
    },
  ): Promise<void> {
    const res = await this.cmmRequest(
      `/${encodeURIComponent(modelName)}/aspects/${encodeURIComponent(aspectShortName)}?select=props`,
      'PUT',
      {
        name: aspectShortName,
        properties: [
          {
            name: prop.name,
            title: prop.title,
            dataType: prop.dataType,
            multiValued: prop.multiValued,
            mandatory: false,
            facetable: 'UNSET',
            indexTokenisationMode: 'TRUE',
          },
        ],
      },
    );

    if (!res.ok && res.status !== 409) {
      const text = await res.text().catch(() => '');
      if (!text.toLowerCase().includes('already exists')) {
        throw new Error(
          `HTTP ${res.status} al registrar propiedad ${prop.name}: ${text.slice(0, 160)}`,
        );
      }
    }
  }

  private async ensureModelActive(modelName: string): Promise<void> {
    const res = await this.cmmRequest(
      `/${encodeURIComponent(modelName)}?select=status`,
      'PUT',
      { status: 'ACTIVE' },
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      if (!text.toLowerCase().includes('already active')) {
        throw new Error(`HTTP ${res.status} al activar modelo ${modelName}`);
      }
    }
  }

  private cmmRequest(
    path: string,
    method: 'GET' | 'POST' | 'PUT',
    body?: Record<string, unknown>,
  ): Promise<Response> {
    return fetch(`${this.cmmBaseUrl}${path}`, {
      method,
      headers: {
        Authorization: this.authHeader,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(Math.min(this.config.timeoutMs, 8000)),
    });
  }
}
