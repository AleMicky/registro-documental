export interface KeycloakTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
}

export interface KeycloakErrorResponse {
  error?: string;
  error_description?: string;
}
