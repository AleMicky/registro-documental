import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildKeycloakAdminConfig,
  type KeycloakAdminConfig,
} from '../../../config';
import {
  KeycloakTokenResponse,
  KeycloakErrorBody,
  CachedToken,
} from './keycloak-api.types';

export class KeycloakApiBase {
  protected readonly logger = new Logger('KeycloakAdminService');
  protected readonly keycloakConfig: KeycloakAdminConfig;
  protected cachedToken: CachedToken | null = null;
  protected inflightTokenRequest: Promise<string> | null = null;

  constructor(protected readonly config: ConfigService) {
    this.keycloakConfig = buildKeycloakAdminConfig(this.config);
  }

  getConfig(): KeycloakAdminConfig {
    return this.keycloakConfig;
  }

  isAdminConfigured(): boolean {
    return Boolean(this.keycloakConfig.adminClientSecret);
  }

  getAccountConsoleUrl(): string {
    const { baseUrl, realm } = this.keycloakConfig;
    return `${baseUrl}/realms/${encodeURIComponent(realm)}/account`;
  }

  buildAdminUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.keycloakConfig.baseUrl}/admin/realms/${encodeURIComponent(
      this.keycloakConfig.realm,
    )}${normalizedPath}`;
  }

  buildTokenUrl(): string {
    return `${this.keycloakConfig.baseUrl}/realms/${encodeURIComponent(
      this.keycloakConfig.realm,
    )}/protocol/openid-connect/token`;
  }

  async getAdminAccessToken(forceRefresh = false): Promise<string> {
    if (
      !forceRefresh &&
      this.cachedToken &&
      Date.now() < this.cachedToken.expiresAt
    ) {
      return this.cachedToken.accessToken;
    }

    if (!forceRefresh && this.inflightTokenRequest) {
      return this.inflightTokenRequest;
    }

    const { adminClientId, adminClientSecret } = this.keycloakConfig;
    if (!adminClientId || !adminClientSecret) {
      throw new ServiceUnavailableException(
        'Falta configurar KEYCLOAK_ADMIN_CLIENT_ID y KEYCLOAK_ADMIN_CLIENT_SECRET para gestionar Keycloak.',
      );
    }

    const requestPromise = this.fetchServiceAccountToken(
      adminClientId,
      adminClientSecret,
    );
    this.inflightTokenRequest = requestPromise;

    try {
      return await requestPromise;
    } finally {
      if (this.inflightTokenRequest === requestPromise) {
        this.inflightTokenRequest = null;
      }
    }
  }

  async fetchServiceAccountToken(
    clientId: string,
    clientSecret: string,
  ): Promise<string> {
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    });

    let response: Response;
    try {
      response = await fetch(this.buildTokenUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        signal: AbortSignal.timeout(this.keycloakConfig.timeoutMs),
      });
    } catch (error) {
      this.logger.error(
        `No se pudo obtener token de servicio de Keycloak: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'No se pudo conectar con Keycloak para obtener el token de administración.',
      );
    }

    if (!response.ok) {
      const errorData = (await response
        .json()
        .catch(() => ({}))) as KeycloakErrorBody;
      const detail =
        errorData.error_description ||
        errorData.errorMessage ||
        errorData.error ||
        `HTTP ${response.status}`;

      if (response.status === 400 || response.status === 401) {
        throw new UnauthorizedException(
          `Credenciales inválidas del Service Account de Keycloak: ${detail}`,
        );
      }
      if (response.status === 403) {
        throw new ForbiddenException(
          `El Service Account de Keycloak no tiene autorización: ${detail}`,
        );
      }

      throw new BadGatewayException(
        `Error al solicitar token administrativo a Keycloak: ${detail}`,
      );
    }

    const tokenData = (await response.json()) as KeycloakTokenResponse;
    const ttlSeconds = Math.max((tokenData.expires_in ?? 60) - 30, 10);
    this.cachedToken = {
      accessToken: tokenData.access_token,
      expiresAt: Date.now() + ttlSeconds * 1000,
    };

    return tokenData.access_token;
  }

  async requestRaw(
    path: string,
    init: RequestInit,
    retried = false,
  ): Promise<Response> {
    const token = await this.getAdminAccessToken(retried);
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    let response: Response;
    try {
      response = await fetch(this.buildAdminUrl(path), {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.keycloakConfig.timeoutMs),
      });
    } catch (error) {
      this.logger.error(
        `Error de conexión hacia Keycloak Admin API (${path}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'No se pudo conectar con Keycloak Admin API.',
      );
    }

    if (response.status === 401 && !retried) {
      this.cachedToken = null;
      return this.requestRaw(path, init, true);
    }

    if (!response.ok) {
      await this.throwHttpException(response);
    }

    return response;
  }

  async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const response = await this.requestRaw(path, init);
    return (await response.json()) as T;
  }

  async requestVoid(path: string, init: RequestInit): Promise<void> {
    await this.requestRaw(path, init);
  }

  async throwHttpException(response: Response): Promise<never> {
    const rawText = await response.text().catch(() => '');
    let errorBody: KeycloakErrorBody = {};

    if (rawText) {
      try {
        errorBody = JSON.parse(rawText) as KeycloakErrorBody;
      } catch {
        errorBody = { errorMessage: rawText };
      }
    }

    const detail =
      errorBody.errorMessage ||
      errorBody.error_description ||
      errorBody.error ||
      `HTTP ${response.status}`;

    switch (response.status) {
      case 400:
        throw new BadRequestException(
          `Solicitud rechazada por Keycloak: ${detail}`,
        );
      case 401:
        throw new UnauthorizedException(
          `No autorizado en Keycloak Admin API: ${detail}`,
        );
      case 403:
        throw new ForbiddenException(
          `El cliente de servicio no tiene permisos suficientes en Keycloak (verifique los roles de realm-management): ${detail}`,
        );
      case 404:
        throw new NotFoundException(
          `Recurso no encontrado en Keycloak: ${detail}`,
        );
      case 409:
        throw new ConflictException(`Conflicto en Keycloak: ${detail}`);
      default:
        throw new BadGatewayException(`Error en Keycloak Admin API: ${detail}`);
    }
  }

  extractIdFromLocation(location: string | null): string | null {
    if (!location) return null;
    const segments = location.split('/').filter(Boolean);
    return segments.length > 0 ? segments[segments.length - 1] : null;
  }
}
