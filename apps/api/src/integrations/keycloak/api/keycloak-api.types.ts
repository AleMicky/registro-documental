export interface KeycloakTokenResponse {
  access_token: string;
  expires_in: number;
  token_type?: string;
}

export interface KeycloakErrorBody {
  error?: string;
  error_description?: string;
  errorMessage?: string;
}

export interface CachedToken {
  accessToken: string;
  expiresAt: number;
}
