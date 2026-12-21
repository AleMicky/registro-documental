import type { AuthenticatedUser } from './auth.types';

export interface MyTwoFactorCredential {
  id: string;
  label: string;
  createdAt: string | null;
}

export interface MyTwoFactorStatus {
  enabled: boolean;
  setupRequired: boolean;
  credentials: MyTwoFactorCredential[];
  accountConsoleUrl: string;
  adminApiAvailable: boolean;
}

export interface MyProfileResponse {
  user: AuthenticatedUser;
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  createdAt: string | null;
  groups: { id: string; name: string; path: string }[];
  twoFactor: MyTwoFactorStatus;
}
