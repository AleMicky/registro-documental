import { ConfigService } from '@nestjs/config';
import type {
  KeycloakCredentialRepresentation,
  KeycloakUserRepresentation,
} from '../types/keycloak-admin.types';
import { KeycloakApiBase } from './keycloak-api.base';
import { KeycloakUsersApi } from './keycloak-users.api';

export class KeycloakCredentialsApi extends KeycloakApiBase {
  constructor(
    config: ConfigService,
    private readonly users: KeycloakUsersApi,
  ) {
    super(config);
  }

  async resetUserPassword(
    userId: string,
    password: string,
    temporary = false,
  ): Promise<void> {
    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/reset-password`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'password',
          value: password,
          temporary,
        }),
      },
    );
  }

  async getUserCredentials(
    userId: string,
  ): Promise<KeycloakCredentialRepresentation[]> {
    return this.requestJson<KeycloakCredentialRepresentation[]>(
      `/users/${encodeURIComponent(userId)}/credentials`,
      { method: 'GET' },
    );
  }

  async deleteUserCredential(
    userId: string,
    credentialId: string,
  ): Promise<void> {
    await this.requestVoid(
      `/users/${encodeURIComponent(userId)}/credentials/${encodeURIComponent(credentialId)}`,
      { method: 'DELETE' },
    );
  }

  async setUserRequiredActions(
    userId: string,
    requiredActions: string[],
  ): Promise<KeycloakUserRepresentation> {
    const current = await this.users.getUserById(userId);
    const uniqueActions = Array.from(
      new Set(requiredActions.map((a) => a.trim()).filter(Boolean)),
    );

    const updatedPayload: Record<string, unknown> = {
      username: current.username,
      firstName: current.firstName ?? '',
      lastName: current.lastName ?? '',
      email: current.email ?? '',
      enabled: current.enabled,
      emailVerified: current.emailVerified ?? true,
      requiredActions: uniqueActions,
    };

    await this.requestVoid(`/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedPayload),
    });

    return this.users.getUserById(userId);
  }
}
