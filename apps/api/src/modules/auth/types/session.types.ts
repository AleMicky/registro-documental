import type { AuthenticatedUser } from './auth.types';

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  user: AuthenticatedUser;
}

export type AuthLoginErrorCode =
  | 'TOTP_REQUIRED'
  | 'TOTP_SETUP_REQUIRED'
  | 'ACCOUNT_SETUP_REQUIRED'
  | 'INVALID_TOTP_OR_CREDENTIALS';
